/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import PropTypes from 'prop-types';
import React, {
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react';
import {flushSync} from 'react-dom';
import ReactFlow, {
	Background,
	Controls,
	addEdge,
	isEdge,
	isNode,
} from 'react-flow-renderer';

import {DefinitionBuilderContext} from '../DefinitionBuilderContext';
import DeserializeUtil from '../source-builder/deserializeUtil';
import {singleEventObserver} from '../util/EventObserver';
import {getUniqueName, uuidv4} from '../util/helpers';
import {DiagramBuilderContextProvider} from './DiagramBuilderContext';
import {nodeTypes} from './components/nodes/utils';
import Sidebar from './components/sidebar/Sidebar';
import {isIdDuplicated} from './components/sidebar/utils';
import edgeTypes from './components/transitions/Edge';
import FloatingConnectionLine from './components/transitions/FloatingConnectionLine';
import getCollidingElements from './util/collisionDetection';
import confirmLeave from './util/confirmLeave';
import layoutElements, {nodesOverlap} from './util/layoutElements';
import populateAssignmentsData from './util/populateAssignmentsData';
import populateNotificationsData from './util/populateNotificationsData';

let ReactFlowDefault = ReactFlow;

// `react-flow-renderer` provides both a commonjs and ESM version.
// We need this logic here so that both work. Unit tests rely on commonjs and
// our DXP runtime uses ESM.

if (ReactFlowDefault.default) {
	ReactFlowDefault = ReactFlowDefault.default;
}

export default function DiagramBuilder({content, readOnly = false}) {
	const {
		blockingError,
		elements,
		setDefinitionDescription,
		setDefinitionName,
		setDefinitionVersion,
		setElements,
		setShowDefinitionInfo,
	} = useContext(DefinitionBuilderContext);
	const reactFlowWrapperRef = useRef(null);
	const [collidingElements, setCollidingElements] = useState(null);
	const [elementRectangle, setElementRectangle] = useState(null);
	const [reactFlowInstance, setReactFlowInstance] = useState(null);
	const [selectedItem, setSelectedItem] = useState(null);
	const [selectedItemNewId, setSelectedItemNewId] = useState(null);
	const [selectedTransitionNewName, setSelectedTransitionNewName] =
		useState(null);
	const [defaultPosition, setDefaultPosition] = useState(null);
	const [scriptedReassignment, setScriptedReassignment] = useState(null);

	const onConnect = (params) => {
		if (
			readOnly ||

			elements.filter(
				(element) =>
					isEdge(element) &&
					element.source === params.source &&
					element.target === params.target
			).length ||
			!confirmLeave(blockingError)
		) {
			return;
		}

		const defaultEdge = !elements.filter(
			(element) =>
				isEdge(element) &&
				element.source === params.source &&
				element.data.defaultEdge
		).length;

		const newEdge = {
			...params,
			arrowHeadType: 'arrowclosed',
			data: {
				defaultEdge,
				name: getUniqueName(
					'transition',
					elements
						.filter(
							(element) =>
								isEdge(element) &&
								element.source === params.source
						)
						.map(({data}) => data.name)
				),
			},
			id: uuidv4(),
			type: 'transition',
		};

		setElements((previousElements) => addEdge(newEdge, previousElements));
		setSelectedItem(newEdge);
	};

	const onConnectEnd = () => {
		singleEventObserver.notify('handle-connect-end', true);
	};

	const onConnectStart = (_, {nodeId}) => {
		singleEventObserver.notify('handle-connect-start', nodeId);
	};

	const onDragOver = (event) => {

		// Files and text can be dragged too; never let the browser open them.

		event.preventDefault();

		if (!elementRectangle) {
			return;
		}

		const reactFlowBounds =
			reactFlowWrapperRef.current.getBoundingClientRect();

		const position = reactFlowInstance.project({
			x:
				event.clientX -
				reactFlowBounds.left -
				elementRectangle.mouseXInRectangle,
			y:
				event.clientY -
				reactFlowBounds.top -
				elementRectangle.mouseYInRectangle,
		});

		setCollidingElements(
			getCollidingElements(elements, elementRectangle, position)
		);

		event.dataTransfer.dropEffect = 'move';
	};

	const onDrop = useCallback(
		(event) => {
			event.preventDefault();

			const type = event.dataTransfer.getData('application/reactflow');

			if (!nodeTypes[type]) {
				setCollidingElements(null);

				return;
			}

			const reactFlowBounds =
				reactFlowWrapperRef.current.getBoundingClientRect();

			const position = reactFlowInstance.project({
				x:
					event.clientX -
					reactFlowBounds.left -
					elementRectangle.mouseXInRectangle,
				y:
					event.clientY -
					reactFlowBounds.top -
					elementRectangle.mouseYInRectangle,
			});

			if (
				!getCollidingElements(elements, elementRectangle, position)
					.length
			) {
				const data = {
					newNode: true,
				};

				setElements((elements) =>
					elements.concat({
						data,
						id: getUniqueName(
							type,
							elements.map(({id}) => id)
						),
						position,
						type,
					})
				);
			}
			setCollidingElements(null);
		},
		[elements, elementRectangle, reactFlowInstance, setElements]
	);

	const onLoad = (reactFlowInstance) => {
		reactFlowInstance.fitView({maxZoom: 1});
		setReactFlowInstance(reactFlowInstance);
	};

	const onNodeDrag = (event, node) => {
		const reactFlowBounds =
			reactFlowWrapperRef.current.getBoundingClientRect();

		const position = reactFlowInstance.project({
			x:
				event.clientX -
				reactFlowBounds.left -
				elementRectangle.mouseXInRectangle,
			y:
				event.clientY -
				reactFlowBounds.top -
				elementRectangle.mouseYInRectangle,
		});

		const filteredElements = elements.filter(
			(element) => element.id !== node.id
		);

		setCollidingElements(
			getCollidingElements(filteredElements, elementRectangle, position)
		);
	};

	const onNodeDragStart = (event) => {
		const elementRectangle = event.currentTarget.getBoundingClientRect();
		const reactFlowBounds =
			reactFlowWrapperRef.current.getBoundingClientRect();

		const position = reactFlowInstance.project({
			x: elementRectangle.left - reactFlowBounds.left,
			y: elementRectangle.top - reactFlowBounds.top,
		});

		setDefaultPosition(position);

		setElementRectangle({
			mouseXInRectangle: event.clientX - elementRectangle.left,
			mouseYInRectangle: event.clientY - elementRectangle.top,
			rectangleHeight: elementRectangle.height,
			rectangleWidth: elementRectangle.width,
		});
	};

	const onNodeDragStop = (event, node) => {
		const reactFlowBounds =
			reactFlowWrapperRef.current.getBoundingClientRect();

		const position = reactFlowInstance.project({
			x:
				event.clientX -
				reactFlowBounds.left -
				elementRectangle.mouseXInRectangle,
			y:
				event.clientY -
				reactFlowBounds.top -
				elementRectangle.mouseYInRectangle,
		});

		flushSync(() => {
			setElements((elements) =>
				elements.map((element) => {
					if (element.id === node.id) {
						element = {
							...element,
							position,
						};
					}

					return element;
				})
			);
		});

		const filteredElements = elements.filter(
			(element) => element.id !== node.id
		);

		if (
			getCollidingElements(filteredElements, elementRectangle, position)
				.length
		) {
			setElements((elements) =>
				elements.map((element) => {
					if (element.id === node.id) {
						element.position = defaultPosition;
					}

					return element;
				})
			);

			setCollidingElements(null);
		}
	};

	useEffect(() => {
		if (selectedItem) {
			setElements((elements) =>
				elements.map((element) => {
					if (element.id === selectedItem.id) {
						element = {
							...element,
							data: {
								...element.data,
								...selectedItem.data,
							},
						};
					}

					return element;
				})
			);
		}

		setShowDefinitionInfo(false);

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedItem]);

	useEffect(() => {
		if (selectedItem) {
			if (
				isNode(selectedItem) &&
				selectedItemNewId &&
				selectedItemNewId.trim() !== '' &&
				!isIdDuplicated(elements, selectedItemNewId.trim())
			) {
				setElements((elements) =>
					elements.map((element) => {
						if (element.id === selectedItem.id) {
							element = {
								...element,
								id: selectedItemNewId,
							};

							setSelectedItemNewId(null);

							setSelectedItem({
								...element,
								renamedFrom: selectedItem.id,
							});
						}
						else if (isEdge(element)) {
							element = {
								...element,
								...(selectedItem.id === element.source && {
									source: selectedItemNewId,
								}),
								...(selectedItem.id === element.target && {
									target: selectedItemNewId,
								}),
							};
						}

						return element;
					})
				);
			}
			else if (isEdge(selectedItem) && selectedTransitionNewName) {
				const updatedTransition = {
					...selectedItem,
					data: {
						...selectedItem.data,
						name: selectedTransitionNewName,
					},
				};

				setSelectedTransitionNewName(null);

				setSelectedItem(updatedTransition);

				setElements((elements) =>
					elements.map((element) => {
						if (element.id === selectedItem.id) {
							return updatedTransition;
						}

						return element;
					})
				);
			}
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedItem, selectedItemNewId, selectedTransitionNewName]);

	useEffect(() => {
		if (content === undefined) {
			return;
		}

		const deserializeUtil = new DeserializeUtil(content);

		// An invalid definition yields no elements; keep what is shown.
		// DefinitionBuilder reports the error.

		if (deserializeUtil.getError()) {
			return;
		}

		let loadedElements = deserializeUtil.getElements();

		// Lay out everything when nodes overlap at the rendered size (7.3 xy
		// was made for smaller nodes) or none has xy; otherwise only the
		// nodes without xy take the dagre spot.

		const needsLayout = loadedElements.some(
			({autoPositioned}) => autoPositioned
		);

		// Placeholder positions of nodes without xy say nothing about overlap.

		const overlap = nodesOverlap(
			loadedElements.filter(({autoPositioned}) => !autoPositioned)
		);

		if (needsLayout || overlap) {
			const laidOut = layoutElements(loadedElements);

			loadedElements = loadedElements.map((element, index) =>
				element.autoPositioned || overlap ? laidOut[index] : element
			);
		}

		const metadata = deserializeUtil.getMetadata();

		setDefinitionDescription?.(metadata.description);
		setDefinitionName?.(metadata.name);
		setDefinitionVersion?.(metadata.version);
		setElements(loadedElements);

		// Resolve role/user names for assignments and notifications.

		let current = true;

		const updateElements = (update) => {
			if (current) {
				setElements(update);
				setSelectedItem((item) => item && update([item])[0]);
			}
		};

		populateAssignmentsData(loadedElements, updateElements);
		populateNotificationsData(loadedElements, updateElements);

		return () => {
			current = false;
		};

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [content]);

	const contextProps = {
		collidingElements,
		elementRectangle,
		readOnly,
		scriptedReassignment,
		selectedItem,
		selectedItemNewId,
		selectedTransitionNewName,
		setCollidingElements,
		setElementRectangle,
		setScriptedReassignment,
		setSelectedItem,
		setSelectedItemNewId,
		setSelectedTransitionNewName,
	};

	return (
		<DiagramBuilderContextProvider {...contextProps}>
			<div className="diagram-builder">
				{/* react-flow positions with LTR coordinates; the portal may be RTL */}

				<div
					className="diagram-area"
					dir="ltr"
					ref={reactFlowWrapperRef}
				>
					<ReactFlowDefault
						connectionLineComponent={FloatingConnectionLine}
						edgeTypes={edgeTypes}
						elements={elements}
						minZoom="0.1"
						nodeTypes={nodeTypes}
						nodesConnectable={!readOnly}
						nodesDraggable={!readOnly}
						onConnect={onConnect}
						onConnectEnd={onConnectEnd}
						onConnectStart={onConnectStart}
						onDragOver={onDragOver}
						onDrop={onDrop}
						onLoad={onLoad}
						onNodeDrag={onNodeDrag}
						onNodeDragStart={onNodeDragStart}
						onNodeDragStop={onNodeDragStop}
					/>

					<Controls showInteractive={false} />

					<Background size={1} />
				</div>

				{!readOnly && <Sidebar />}
			</div>
		</DiagramBuilderContextProvider>
	);
}

DiagramBuilder.propTypes = {
	content: PropTypes.string,
	readOnly: PropTypes.bool,
};
