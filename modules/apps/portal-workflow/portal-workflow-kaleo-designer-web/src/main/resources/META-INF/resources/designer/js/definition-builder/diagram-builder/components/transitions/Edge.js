/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import classNames from 'classnames';
import PropTypes from 'prop-types';
import React, {useContext, useMemo} from 'react';
import {
	EdgeText,
	Position,
	getBezierPath,
	useStoreState,
} from 'react-flow-renderer';

import {DefinitionBuilderContext} from '../../../DefinitionBuilderContext';
import {DiagramBuilderContext} from '../../DiagramBuilderContext';
import confirmLeave from '../../util/confirmLeave';
import getBezierEdgeCenter from '../../util/getBezierEdgeCenter';
import MarkerEndDefinition, {getMarkerEndId} from './MarkerEndDefinition';
import {getEdgeParams} from './utils';

function Edge(props) {
	const {
		data: {defaultEdge = true, name},
		id,
		source,
		style = {},
		target,
	} = props;

	const {blockingError, elements} = useContext(DefinitionBuilderContext);
	const {selectedItem, setSelectedItem} = useContext(DiagramBuilderContext);

	const nodes = useStoreState((state) => state.nodes);

	const sourceNode = useMemo(
		() => nodes.find((node) => node.id === source),
		[source, nodes]
	);
	const targetNode = useMemo(
		() => nodes.find((node) => node.id === target),
		[target, nodes]
	);

	const {sourcePos, sx, sy, targetPos, tx, ty} = getEdgeParams(
		sourceNode,
		targetNode
	);

	// Spread the transitions between the same two nodes, in either direction.

	const siblings = elements.filter(
		(element) =>
			(element.source === source && element.target === target) ||
			(element.source === target && element.target === source)
	);

	const offset =
		siblings.findIndex((element) => element.id === id) -
		(siblings.length - 1) / 2;

	const getOffsets = (position) =>
		position === Position.Left || position === Position.Right
			? [0, offset * 24]
			: [offset * 80, 0];

	const [sourceOffsetX, sourceOffsetY] = getOffsets(sourcePos);
	const [targetOffsetX, targetOffsetY] = getOffsets(targetPos);

	const newSourceX = sx + sourceOffsetX;
	const newSourceY = sy + sourceOffsetY;
	const newTargetX = tx + targetOffsetX;
	const newTargetY = ty + targetOffsetY;

	const drawn = getBezierPath({
		sourcePosition: sourcePos,
		sourceX: newSourceX,
		sourceY: newSourceY,
		targetPosition: targetPos,
		targetX: newTargetX,
		targetY: newTargetY,
	});

	const [edgeCenterX, edgeCenterY] = getBezierEdgeCenter({
		curvature: 0.25,
		sourcePosition: sourcePos,
		sourceX: newSourceX,
		sourceY: newSourceY,
		targetPosition: targetPos,
		targetX: newTargetX,
		targetY: newTargetY,
	});

	const selected = selectedItem?.id === id;

	const edgeStyle = {
		...style,
		strokeDasharray: 0,
		strokeWidth: 2,
	};

	if (!defaultEdge) {
		edgeStyle.strokeDasharray = 5;
	}

	return (
		<g className={classNames('react-flow__connection', {selected})}>
			<MarkerEndDefinition edgeId={id} />

			<path
				className="react-flow__edge-path"
				d={drawn}
				id={id}
				markerEnd={`url(#${getMarkerEndId(id)})`}
				style={edgeStyle}
			/>

			<EdgeText
				label={name}
				labelBgBorderRadius="13px"
				labelBgPadding={[8, 4]}
				labelShowBg={true}
				labelStyle={{fontWeight: 600}}
				onClick={() => {
					if (selected || confirmLeave(blockingError)) {
						setSelectedItem(props);
					}
				}}
				x={edgeCenterX}
				y={
					edgeCenterY +
					offset * 42 -
					(sourceOffsetY + targetOffsetY) / 2
				}
			/>
		</g>
	);
}

Edge.propTypes = {
	data: PropTypes.shape({
		defaultEdge: PropTypes.bool,
		name: PropTypes.string,
	}),
	id: PropTypes.string.isRequired,
	source: PropTypes.string,
	sourcePosition: PropTypes.string,
	sourceX: PropTypes.number,
	sourceY: PropTypes.number,
	style: PropTypes.object,
	target: PropTypes.string,
	targetPosition: PropTypes.string,
	targetX: PropTypes.number,
	targetY: PropTypes.number,
};

const edgeTypes = {
	transition: Edge,
};

export default edgeTypes;
