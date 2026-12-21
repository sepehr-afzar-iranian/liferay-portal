/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render, wait, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'fs';
import path from 'path';
import React from 'react';

import DefinitionBuilder from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilder';

const SINGLE_APPROVER = fs.readFileSync(
	path.join(
		__dirname,
		'../../../dependencies/single-approver-definition.xml'
	),
	'utf8'
);

const UNSUPPORTED = SINGLE_APPROVER.replace(
	/(<task>\s*<name>review<\/name>)/,
	'$1\n\t\t<foo>bar</foo>'
);

// @testing-library/react 8 has no `screen`.

const screen = within(document.body);

const drag = (element) => {
	fireEvent.mouseDown(element, {button: 0, clientX: 10, clientY: 10});
	fireEvent.mouseMove(document, {clientX: 210, clientY: 210});
	fireEvent.mouseUp(document, {clientX: 210, clientY: 210});
};

// Parses, but DeserializeUtil.getElements() throws on the metadata.

const ROUND_TRIP_FAILS = SINGLE_APPROVER.replace(
	/<metadata>[\s\S]*?<\/metadata>/,
	'<metadata>x</metadata>'
);

const props = {
	displayNames: ['English (United States)'],
	languageIds: ['en_US'],
	name: 'Single Approver',
	portletNamespace: '_ns_',
	publishURL: 'http://localhost/publish',
	saveURL: 'http://localhost/save',
	translations: {en_US: 'Single Approver'},
};

const spySubmit = () => {
	const submitted = [];

	jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(
		function () {
			submitted.push(this);
		}
	);

	return submitted;
};

describe('readOnlyUnsupported', () => {
	afterEach(() => {
		cleanup();
		jest.restoreAllMocks();
	});

	it('opens unsupported content read-only and saves it byte-for-byte', async () => {
		expect(UNSUPPORTED).toContain('<foo>bar</foo>');

		const submitted = spySubmit();

		render(<DefinitionBuilder {...props} content={UNSUPPORTED} />);

		await wait(() =>
			expect(
				document.querySelector('.react-flow__node-task')
			).toBeTruthy()
		);

		// Dragging moves a node in normal mode (DefinitionBuilder spec);
		// here it must not.

		const task = document.querySelector('.react-flow__node-task');
		const position = task.style.transform;

		drag(task);

		expect(
			document.querySelector('.react-flow__node-task').style.transform
		).toBe(position);
		expect(document.querySelector('.sidebar')).toBeNull();

		expect(screen.getByRole('alert')).toHaveTextContent(
			'task[name=review]/foo'
		);

		userEvent.click(screen.getByText('save'));

		expect(submitted).toHaveLength(1);
		expect(submitted[0].getAttribute('action')).toBe(props.saveURL);
		expect(submitted[0].elements['_ns_content'].value).toBe(UNSUPPORTED);
		expect(submitted[0].elements['_ns_name'].value).toBe(props.name);
	});

	it('says unparseable content could not be parsed and saves it verbatim', () => {
		const submitted = spySubmit();

		const broken = '<workflow-definition><state>';

		render(<DefinitionBuilder {...props} content={broken} />);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'please-enter-valid-content'
		);
		expect(screen.getByRole('alert')).not.toHaveTextContent(
			'(parse error)'
		);

		userEvent.click(screen.getByText('publish'));

		expect(submitted).toHaveLength(1);
		expect(submitted[0].getAttribute('action')).toBe(props.publishURL);
		expect(submitted[0].elements['_ns_content'].value).toBe(broken);
	});

	it('keeps content that fails the round trip out of the diagram and saves it verbatim', () => {
		expect(ROUND_TRIP_FAILS).toContain('<metadata>x</metadata>');

		const submitted = spySubmit();

		render(<DefinitionBuilder {...props} content={ROUND_TRIP_FAILS} />);

		expect(screen.getByRole('alert')).toHaveTextContent(
			'(round trip failed)'
		);
		expect(screen.getByLabelText('diagram-view')).toBeInTheDocument();
		expect(document.querySelector('.CodeMirror')).toBeTruthy();

		userEvent.click(screen.getByText('save'));

		expect(submitted).toHaveLength(1);
		expect(submitted[0].elements['_ns_content'].value).toBe(
			ROUND_TRIP_FAILS
		);
	});
});
