/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {
	act,
	cleanup,
	createEvent,
	fireEvent,
	render,
	wait,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'fs';
import path from 'path';
import React from 'react';

import DefinitionBuilder from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilder';

// 7.3 port: Save/Publish post a form (submitDefinition) instead of fetching
// the headless API, and a blocking error disables them and shows a Clay
// alert instead of opening a toast on click. @testing-library/react 8 and
// dom 5 have no `screen`, no role `name` option, no auto cleanup and no
// `dataTransfer` event init, and user-event 4 has no `clear`; the helpers
// below stand in for them.

const screen = within(document.body);

const connectNodes = (sourceHandle, targetHandle) => {
	act(() => {
		document.elementFromPoint = () => sourceHandle;

		sourceHandle.dispatchEvent(
			new MouseEvent('mousedown', {bubbles: true})
		);

		document.elementFromPoint = () => targetHandle;

		document.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
	});
};

const dropNode = (type, clientX) => {
	const data = {};

	const dataTransfer = {
		getData: (format) => data[format],
		setData: (format, value) => {
			data[format] = value;
		},
	};

	const fire = (element, eventName, init) => {
		const event = createEvent[eventName](element, init || {});

		Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});

		fireEvent(element, event);
	};

	fire(document.querySelector(`.sidebar .${type}-node`), 'dragStart');
	fire(document.querySelector('.react-flow'), 'drop', {
		clientX,
		clientY: 600,
	});
};

const getNode = (type) =>
	document.querySelector(`.react-flow__node-${type} .node`);

const getLabelInput = () =>
	document.getElementById('workflowDefinitionBaseNodeLabel');

const getNameInput = () =>
	document.getElementById('workflowDefinitionBaseNodeName');

const getDescriptionInput = () =>
	document.getElementById('workflowDefinitionBaseNodeDescription');

const getStartNode = () => document.querySelector('.react-flow__node-start');

const getNodeIds = () =>
	Array.from(document.querySelectorAll('.react-flow__node')).map((node) =>
		node.getAttribute('data-id')
	);

const getSourceEditor = () => document.querySelector('.CodeMirror').CodeMirror;

// user-event 4 fires outside act(), so effects (e.g. CodeMirror mounting)
// would not have run when the next line looks.

const click = (element) =>
	act(() => {
		userEvent.click(element);
	});

const clear = (input) => fireEvent.change(input, {target: {value: ''}});

const spySubmit = () => {
	const submitted = [];

	jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(
		function () {
			submitted.push(this);
		}
	);

	return submitted;
};

const SINGLE_APPROVER = fs.readFileSync(
	path.join(
		__dirname,
		'../../../dependencies/single-approver-definition.xml'
	),
	'utf8'
);

const props = {
	displayNames: ['English (United States)'],
	languageIds: ['en_US'],
	name: '',
	portletNamespace: '_ns_',
	publishURL: 'http://localhost/publish',
	saveURL: 'http://localhost/save',
	title: 'New Workflow',
	translations: {},
	version: '0',
};

describe('The DefinitionBuilder component should', () => {
	let container;

	beforeAll(async () => {
		const renderResult = render(<DefinitionBuilder {...props} />);

		container = renderResult.container;
	});

	afterEach(() => {
		cleanup();
		jest.restoreAllMocks();
	});

	beforeEach(() => {
		jest.clearAllMocks();
	});

	it('Be rendered with DiagramBuilder and UpperToolbar', () => {
		const diagramBuilder = container.querySelector('div.diagram-builder');
		const upperToolbar = container.querySelector('nav.upper-toolbar');

		expect(diagramBuilder).toBeTruthy();
		expect(upperToolbar).toBeTruthy();
	});

	it('Render without any props', () => {
		render(<DefinitionBuilder />);

		expect(document.querySelector('nav.upper-toolbar')).toBeTruthy();
		expect(getNode('start')).toBeTruthy();
	});

	it('Let nodes be dragged in normal mode', () => {
		render(<DefinitionBuilder {...props} />);

		const position = getStartNode().style.transform;

		fireEvent.mouseDown(getStartNode(), {
			button: 0,
			clientX: 10,
			clientY: 10,
		});
		fireEvent.mouseMove(document, {clientX: 210, clientY: 210});
		fireEvent.mouseUp(document, {clientX: 210, clientY: 210});

		expect(getStartNode().style.transform).not.toBe(position);
	});

	it('Block saving when a node label or name is blank', async () => {
		const submitted = spySubmit();

		render(<DefinitionBuilder {...props} />);

		dropNode('task', 600);

		const labelInput = getLabelInput();

		clear(labelInput);
		await userEvent.type(labelInput, ' ');

		expect(screen.getAllByText('this-field-is-required')).toHaveLength(1);

		const nameInput = getNameInput();

		clear(nameInput);

		expect(screen.getAllByText('this-field-is-required')).toHaveLength(2);

		await userEvent.type(nameInput, ' ');

		expect(screen.getAllByText('this-field-is-required')).toHaveLength(2);

		expect(screen.getByText('save').closest('button')).toBeDisabled();

		click(screen.getByText('save'));

		expect(submitted).toHaveLength(0);

		const alert = screen.getByRole('alert');

		expect(alert).toHaveTextContent(
			'some-fields-need-to-be-filled'.slice(0, -1)
		);
		expect(alert).toHaveTextContent(
			'please-fill-out-the-fields-before-saving-or-publishing'
		);
	});

	it('Block saving when two nodes have the same name', async () => {
		const submitted = spySubmit();

		render(<DefinitionBuilder {...props} />);

		click(getNode('start'));

		const nameInput = getNameInput();

		const startNodeName = nameInput.value;

		click(getNode('end'));
		clear(nameInput);
		await userEvent.type(nameInput, startNodeName);

		expect(
			screen.getByText('a-node-with-that-name-already-exists')
		).toBeInTheDocument();

		expect(screen.getByText('save').closest('button')).toBeDisabled();

		click(screen.getByText('save'));

		expect(submitted).toHaveLength(0);

		const alert = screen.getByRole('alert');

		expect(alert).toHaveTextContent(
			'you-have-the-same-name-in-two-nodes'.slice(0, -1)
		);
		expect(alert).toHaveTextContent(
			'please-rename-this-with-another-words'
		);
	});

	it('Connect two nodes only once in the same direction', async () => {
		const submitted = spySubmit();

		render(<DefinitionBuilder {...props} />);

		const endTargetHandle = document.querySelector(
			'.react-flow__node-end [data-handleid="rightTarget"]'
		);
		const startSourceHandle = document.querySelector(
			'.react-flow__node-start [data-handleid="rightSource"]'
		);

		connectNodes(startSourceHandle, endTargetHandle);

		click(screen.getByLabelText('back'));

		connectNodes(startSourceHandle, endTargetHandle);

		click(screen.getByText('save'));

		const content = submitted[0].elements['_ns_content'].value;

		expect(content.match(/<transition>/g)).toHaveLength(1);
	});

	it('Fill new nodes with default information', async () => {
		render(<DefinitionBuilder {...props} />);

		dropNode('task', 600);

		expect(screen.getByText('asset-creator')).toBeInTheDocument();
		expect(getDescriptionInput()).toHaveValue(
			'ask-a-user-to-work-on-the-item'
		);
		expect(getLabelInput()).toHaveValue('task');
		expect(getNameInput().value).not.toBe('');

		click(screen.getByLabelText('back'));

		dropNode('fork', 900);

		expect(getDescriptionInput()).toHaveValue(
			'split-the-workflow-into-multiple-paths'
		);

		click(getNode('end'));

		expect(getDescriptionInput()).toHaveValue('conclude-the-workflow');

		click(getNode('start'));

		expect(getDescriptionInput()).toHaveValue('begin-a-workflow');
	});

	it('Highlight and show the information of the selected node', async () => {
		render(<DefinitionBuilder {...props} />);

		dropNode('task', 600);

		expect(getNode('end')).not.toHaveClass('selected');
		expect(getNode('task')).toHaveClass('selected');

		const nameInput = getNameInput();

		clear(nameInput);
		await userEvent.type(nameInput, 'TaskId01');

		click(getNode('start'));

		expect(getNode('start')).toHaveClass('selected');
		expect(getNode('task')).not.toHaveClass('selected');

		click(getNode('end'));

		expect(getNode('end')).toHaveClass('selected');
		expect(getNode('start')).not.toHaveClass('selected');

		click(getNode('task'));

		expect(getNode('end')).not.toHaveClass('selected');
		expect(getNode('task')).toHaveClass('selected');
		expect(getNameInput()).toHaveValue('TaskId01');
	});

	it('Save from the diagram exactly the XML the source view shows', () => {
		const submitted = spySubmit();

		render(<DefinitionBuilder {...props} />);

		click(screen.getByLabelText('source-view'));

		const shown = getSourceEditor().getValue();

		expect(shown).toContain('<workflow-definition');

		click(screen.getByLabelText('diagram-view'));
		click(screen.getByText('save'));

		// CodeMirror reports its lines joined with \n; the serializer writes
		// \r\n.

		expect(
			submitted[0].elements['_ns_content'].value.replace(/\r\n/g, '\n')
		).toBe(shown);
	});

	it('Keep diagram edits across an unchanged source view round trip', () => {
		render(<DefinitionBuilder {...props} />);

		dropNode('task', 600);

		const ids = getNodeIds();

		expect(ids).toHaveLength(3);

		click(screen.getByLabelText('source-view'));
		click(screen.getByLabelText('diagram-view'));

		expect(getNodeIds()).toEqual(ids);
	});

	it('invalidSourceKeepsText', async () => {
		render(<DefinitionBuilder {...props} content={SINGLE_APPROVER} />);

		await wait(() => expect(getNode('task')).toBeTruthy());

		const ids = getNodeIds();

		expect(ids.length).toBeGreaterThan(2);

		click(screen.getByLabelText('source-view'));

		const invalid = '<workflow-definition><state>';

		act(() => {
			const editor = getSourceEditor();

			editor.replaceRange(
				invalid,
				{ch: 0, line: 0},
				{ch: 0, line: editor.lineCount()}
			);
		});

		click(screen.getByLabelText('diagram-view'));

		expect(screen.getByRole('alert')).toHaveTextContent(
			'please-enter-valid-content'
		);
		expect(getSourceEditor().getValue()).toBe(invalid);
		expect(screen.getByLabelText('diagram-view')).toBeInTheDocument();
		expect(getNodeIds()).toEqual(ids);
	});

	it('Keep the diagram when switching to source text that fails the round trip', async () => {
		render(<DefinitionBuilder {...props} content={SINGLE_APPROVER} />);

		await wait(() => expect(getNode('task')).toBeTruthy());

		const ids = getNodeIds();

		click(screen.getByLabelText('source-view'));

		const text = getSourceEditor()
			.getValue()
			.replace(
				/<metadata>[\s\S]*?<\/metadata>/,
				'<metadata>x</metadata>'
			);

		act(() => {
			const editor = getSourceEditor();

			editor.replaceRange(
				text,
				{ch: 0, line: 0},
				{ch: 0, line: editor.lineCount()}
			);
		});

		click(screen.getByLabelText('diagram-view'));

		expect(screen.getByRole('alert')).toHaveTextContent(
			'the-diagram-cannot-show-this-definition-edit-it-in-the-source-view'
		);
		expect(getSourceEditor().getValue()).toBe(text);
		expect(screen.getByLabelText('diagram-view')).toBeInTheDocument();
		expect(getNodeIds()).toEqual(ids);
	});
});
