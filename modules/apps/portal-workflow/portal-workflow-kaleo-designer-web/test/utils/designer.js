/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	act,
	createEvent,
	fireEvent,
	render,
	wait,
} from '@testing-library/react';
import * as frontendJSWebModule from 'frontend-js-web';
import React from 'react';

import DefinitionBuilder from '../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilder';

// Drive the whole designer and read what it posts.

export function getDefinition(task) {
	return `<?xml version="1.0"?>
<workflow-definition xmlns="urn:liferay.com:liferay-workflow_7.3.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:liferay.com:liferay-workflow_7.3.0 http://www.liferay.com/dtd/liferay-workflow-definition_7_3_0.xsd">
	<name>Test</name>
	<version>1</version>
	<state>
		<name>begin</name>
		<metadata><![CDATA[{"xy": [0, 0]}]]></metadata>
		<initial>true</initial>
		<transitions>
			<transition><name>go</name><target>Review</target><default>true</default></transition>
		</transitions>
	</state>
	<task>
		<name>Review</name>
		<metadata><![CDATA[{"xy": [0, 200]}]]></metadata>
		${task}
		<transitions>
			<transition><name>done</name><target>finish</target><default>true</default></transition>
		</transitions>
	</task>
	<state>
		<name>finish</name>
		<metadata><![CDATA[{"terminal": true, "xy": [0, 400]}]]></metadata>
	</state>
</workflow-definition>`;
}

export function getNotification({
	name,
	recipients = '<user />',
	types = ['email'],
}) {
	return `<notification>
	<name>${name}</name>
	<template><![CDATA[text of ${name}]]></template>
	<template-language>text</template-language>
	${types
		.map((type) => `<notification-type>${type}</notification-type>`)
		.join('')}
	${recipients && `<recipients>${recipients}</recipients>`}
	<execution-type>onEntry</execution-type>
</notification>`;
}

export function getAction(name) {
	return `<action>
	<name>${name}</name>
	<script><![CDATA[run]]></script>
	<script-language>groovy</script-language>
	<execution-type>onEntry</execution-type>
</action>`;
}

// `respond` maps the request URL to a body, a rejected promise or a promise
// that stays pending; global.fetch is what BaseUser's useResource calls.

export function mockFetch(respond) {
	const response = (url) =>
		Promise.resolve(respond(decodeURIComponent(url))).then((body) => ({
			json: () => Promise.resolve(body),
			ok: true,
			status: 200,
		}));

	global.fetch = jest.fn(response);

	return jest
		.spyOn(frontendJSWebModule, 'fetch')
		.mockImplementation(response);
}

export const flush = () =>
	act(() => new Promise((resolve) => setTimeout(resolve, 20)));

// react-flow draws no transition between nodes without a size. CodeMirror
// measures more than jsdom supports then, so only for tests without it.

export function mockNodeSize() {
	['offsetHeight', 'offsetWidth'].forEach((property) =>
		jest.spyOn(HTMLElement.prototype, property, 'get').mockReturnValue(100)
	);

	SVGElement.prototype.getBBox = () => ({height: 0, width: 0, x: 0, y: 0});
}

const submitted = [];

export async function renderDesigner(props = {}) {
	submitted.length = 0;

	jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(
		function () {
			submitted.push(this);
		}
	);

	const result = render(
		<DefinitionBuilder
			languageIds={['en_US']}
			portletNamespace="_ns_"
			{...props}
		/>
	);

	await wait(() =>
		expect(document.querySelector('.react-flow__node')).toBeTruthy()
	);

	await flush();

	return result;
}

export const $ = (selector) => document.querySelector(selector);

export async function editSource(edit) {
	act(() => {
		const editor = $('.CodeMirror').CodeMirror;

		editor.replaceRange(
			edit(editor.getValue()),
			{ch: 0, line: 0},
			{ch: 0, line: editor.lineCount()}
		);
	});

	await flush();
}

export const getButton = (text, container = document) =>
	Array.from(container.querySelectorAll('button')).find(
		(button) =>
			button.textContent.trim() === text ||
			button.getAttribute('aria-label') === text
	);

export async function click(element) {
	fireEvent.click(element);

	await flush();
}

export const getNode = (name) =>
	$(`.react-flow__node[data-id="${name}"] .node`);

export const getNodeLabels = () =>
	Array.from(document.querySelectorAll('.react-flow__node .node-label')).map(
		(label) => label.textContent
	);

export const getEdgeLabels = () =>
	Array.from(document.querySelectorAll('.react-flow__edge-text')).map(
		(label) => label.textContent
	);

export const clickNode = (name) => click(getNode(name));

export const clickEdge = (name) =>
	click(
		Array.from(document.querySelectorAll('.react-flow__edge-text')).find(
			(label) => label.textContent === name
		)
	);

export async function type(element, value) {
	fireEvent.change(element, {target: {value}});
	fireEvent.blur(element);

	await flush();
}

export function connect(source, target) {
	const sourceHandle = $(
		`.react-flow__node[data-id="${source}"] [data-handleid="rightSource"]`
	);
	const targetHandle = $(
		`.react-flow__node[data-id="${target}"] [data-handleid="rightTarget"]`
	);

	act(() => {
		document.elementFromPoint = () => sourceHandle;

		sourceHandle.dispatchEvent(
			new MouseEvent('mousedown', {bubbles: true})
		);

		document.elementFromPoint = () => targetHandle;

		document.dispatchEvent(new MouseEvent('mouseup', {bubbles: true}));
	});
}

export async function drop(nodeType, clientX) {
	const data = {};

	const dataTransfer = {
		getData: (format) => data[format],
		setData: (format, value) => {
			data[format] = value;
		},
	};

	const fire = (element, eventName, init = {}) => {
		const event = createEvent[eventName](element, init);

		Object.defineProperty(event, 'dataTransfer', {value: dataTransfer});

		fireEvent(element, event);
	};

	if (getButton('back')) {
		await click(getButton('back'));
	}

	fire($(`.sidebar .${nodeType}-node`), 'dragStart');
	fire($('.react-flow'), 'drop', {clientX, clientY: 600});

	await flush();
}

export async function save() {
	await click(getButton('save'));

	expect(submitted).toHaveLength(1);

	const xml = submitted[0].elements['_ns_content'].value;

	return new DOMParser().parseFromString(
		xml.replace(/\r\n?/g, '\n'),
		'application/xml'
	);
}

export const texts = (element, selector) =>
	Array.from(element.querySelectorAll(selector)).map((node) =>
		node.textContent.trim()
	);
