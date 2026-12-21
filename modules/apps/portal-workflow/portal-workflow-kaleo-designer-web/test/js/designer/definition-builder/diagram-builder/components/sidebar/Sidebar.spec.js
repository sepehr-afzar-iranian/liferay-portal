/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render, wait} from '@testing-library/react';
import React, {useContext} from 'react';

import {DefinitionBuilderContext} from '../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilderContext';
import {defaultLanguageId} from '../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/constants';
import Sidebar, {
	contents,
} from '../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/Sidebar';
import MockDefinitionBuilderContext from '../../../../../../mock/MockDefinitionBuilderContext';
import MockDiagramBuilderContext from '../../../../../../mock/MockDiagramBuilderContext';

const nodeTypes = [
	'condition',
	'end',
	'fork',
	'join',
	'join-xor',
	'start',
	'state',
	'task',
];

describe('The Sidebar component should', () => {
	let container;

	afterEach(cleanup);

	it('Be rendered with correct title and all node types', () => {
		const renderResult = render(
			<MockDefinitionBuilderContext>
				<MockDiagramBuilderContext>
					<Sidebar />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		container = renderResult.container;

		const title = container.querySelector('span.title');

		expect(title).toHaveTextContent('nodes');

		const nodes = container.querySelectorAll('div.node');

		expect(nodes.length).toBe(8);
		expect(nodes[0].classList).toContain('condition-node');
		expect(nodes[1].classList).toContain('end-node');
		expect(nodes[2].classList).toContain('fork-node');
		expect(nodes[3].classList).toContain('join-node');
		expect(nodes[4].classList).toContain('join-xor-node');
		expect(nodes[5].classList).toContain('start-node');
		expect(nodes[6].classList).toContain('state-node');
		expect(nodes[7].classList).toContain('task-node');
	});

	it('Be rendered with selected node info when a node is selected', () => {
		const renderResult = render(
			<MockDefinitionBuilderContext>
				<MockDiagramBuilderContext
					mockSelectedNode={{
						data: {label: {[defaultLanguageId]: 'start node'}},
						id: 'node_0',
						type: 'start',
					}}
				>
					<Sidebar />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		container = renderResult.container;

		const title = container.querySelector('span.title');
		const panel = container.querySelector('div.panel');

		expect(title).toHaveTextContent('start');
		expect(panel).toHaveTextContent('information');

		const labels = container.querySelectorAll('label');

		expect(labels.length).toBe(3);
		expect(labels[0]).toHaveTextContent('label*');
		expect(labels[1]).toHaveTextContent('node name*');
		expect(labels[2]).toHaveTextContent('description');

		const inputLabel = container.querySelector(
			'input#workflowDefinitionBaseNodeLabel'
		);
		const inputName = container.querySelector(
			'input#workflowDefinitionBaseNodeName'
		);
		const textareaDescription = container.querySelector(
			'textarea#workflowDefinitionBaseNodeDescription'
		);

		expect(inputLabel).toHaveValue('start node');
		expect(inputName).toHaveValue('node_0');
		expect(textareaDescription).toHaveValue('');
	});

	it('Have the correct sections according to each node type', () => {
		nodeTypes.forEach((type) => {
			const {sections} = contents[type];

			if (type === 'task') {
				expect(sections[0]).toContain('nodeInformation');
				expect(sections[1]).toContain('assignmentsSummary');
				expect(sections[2]).toContain('notificationsSummary');
				expect(sections[3]).toContain('actionsSummary');
				expect(sections[4]).toContain('timersSummary');

				return;
			}

			expect(sections[0]).toContain('nodeInformation');
			expect(sections[1]).toContain('notificationsSummary');
			expect(sections[2]).toContain('actionsSummary');
		});
	});

	it('Show the assignments and timers sections only for task nodes', () => {
		const {getByText, unmount} = render(
			<MockDefinitionBuilderContext>
				<MockDiagramBuilderContext
					mockSelectedNode={{
						data: {
							assignments: {assignmentType: ['user']},
							label: {[defaultLanguageId]: 'task node'},
						},
						id: 'node_0',
						type: 'task',
					}}
				>
					<Sidebar />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		expect(getByText('asset-creator')).toBeInTheDocument();
		expect(getByText('assignments')).toBeInTheDocument();
		expect(getByText('timers')).toBeInTheDocument();

		unmount();

		const {getAllByText, queryByText} = render(
			<MockDefinitionBuilderContext>
				<MockDiagramBuilderContext
					mockSelectedNode={{
						data: {label: {[defaultLanguageId]: 'condition node'}},
						id: 'node_1',
						type: 'condition',
					}}
				>
					<Sidebar />
				</MockDiagramBuilderContext>

				<MockDiagramBuilderContext
					mockSelectedNode={{
						data: {label: {[defaultLanguageId]: 'end node'}},
						id: 'node_2',
						type: 'end',
					}}
				>
					<Sidebar />
				</MockDiagramBuilderContext>

				<MockDiagramBuilderContext
					mockSelectedNode={{
						data: {label: {[defaultLanguageId]: 'start node'}},
						id: 'node_3',
						type: 'start',
					}}
				>
					<Sidebar />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		expect(getAllByText('actions')).toHaveLength(3);
		expect(queryByText('assignments')).not.toBeInTheDocument();
		expect(queryByText('timers')).not.toBeInTheDocument();
	});

	it('Open the current item from a button, since the portal SPA navigates on href="#" links', () => {
		const {container, getByText} = render(
			<MockDefinitionBuilderContext>
				<MockDiagramBuilderContext
					mockSelectedNode={{
						data: {
							actions: {name: ['action']},
							assignments: {assignmentType: ['user']},
							label: {[defaultLanguageId]: 'task node'},
							notifications: {name: ['notification']},
						},
						id: 'node_0',
						type: 'task',
					}}
				>
					<Sidebar />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		expect(container.querySelector('a')).toBeNull();

		fireEvent.click(getByText('asset-creator').closest('button'));

		expect(getByText('select-assignment')).toBeInTheDocument();
	});

	it('Remove the selected node and its edges when the delete action is confirmed', async () => {
		const mockElements = [
			{
				data: {label: {[defaultLanguageId]: 'start'}},
				id: 'start',
				position: {x: 0, y: 0},
				type: 'start',
			},
			{
				data: {label: {[defaultLanguageId]: 'review'}},
				id: 'review',
				position: {x: 0, y: 100},
				type: 'task',
			},
			{
				data: {label: {[defaultLanguageId]: 'end'}},
				id: 'end',
				position: {x: 0, y: 200},
				type: 'end',
			},
			{
				id: 'start-review',
				source: 'start',
				target: 'review',
				type: 'transition',
			},
			{
				id: 'review-end',
				source: 'review',
				target: 'end',
				type: 'transition',
			},
		];

		let currentElements;

		const ElementsProbe = () => {
			({elements: currentElements} = useContext(
				DefinitionBuilderContext
			));

			return null;
		};

		const {container, getByTitle} = render(
			<MockDefinitionBuilderContext mockElements={mockElements}>
				<ElementsProbe />

				<MockDiagramBuilderContext mockSelectedNode={mockElements[1]}>
					<Sidebar />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		expect(currentElements).toHaveLength(5);

		fireEvent.click(container.querySelector('.trash-button'));

		await wait(() => getByTitle('delete'));

		fireEvent.click(getByTitle('delete'));

		await wait(() =>
			expect(currentElements.map(({id}) => id)).toEqual(['start', 'end'])
		);
	});
});
