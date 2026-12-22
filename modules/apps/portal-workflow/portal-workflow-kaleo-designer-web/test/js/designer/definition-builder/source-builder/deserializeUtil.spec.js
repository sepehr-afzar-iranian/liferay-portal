/**
 * SPDX-FileCopyrightText: (c) 2025 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fs from 'fs';
import path from 'path';

import DeserializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';

const getElements = (xmlDefinition) =>
	new DeserializeUtil(xmlDefinition).getElements();

const readFixture = (fileName) =>
	fs.readFileSync(
		path.join(__dirname, `../../../../dependencies/${fileName}`),
		'utf8'
	);

describe('Deserializing a notification whose recipient roles omit auto-create', () => {
	it('Reads every role and leaves auto-create unset', () => {
		const elements = getElements(
			readFixture(
				'recipients-with-no-auto-create-roles-workflow-definition.xml'
			)
		);

		const task = elements.find((element) => element.id === 'Review');

		expect(task.data.notifications.recipients[0][0]).toEqual({
			assignmentType: ['roleType'],
			roleName: ['Portal Content Reviewer', 'Portal Content Publisher'],
			roleType: ['regular', 'regular'],
		});
	});
});

describe('Deserializing transitions that share a name', () => {
	it('Renames a transition only when its source node already uses the name', () => {
		const transitions = getElements(
			readFixture('same-name-transitions-workflow-definition.xml')
		).filter((element) => element.type === 'transition');

		expect(
			transitions.map(({data, source, target}) => [
				source,
				target,
				data.name,
			])
		).toEqual(
			expect.arrayContaining([
				['Start', 'Parent Task', 'transitionName'],
				['Parent Task', 'Child Task 1', 'transitionName'],
				['Parent Task', 'Child Task 2', 'Parent Task_transitionName_Child Task 2'],
				['Child Task 1', 'End', 'transitionName'],
				['Child Task 2', 'End', 'transitionName'],
			])
		);
		expect(transitions).toHaveLength(5);
	});
});

// The engine reads a missing <default> as true, and follows the last of
// several default transitions.

describe('Deserializing default transitions', () => {
	const getDefaults = (...defaults) =>
		getElements(`<workflow-definition>
			<task>
				<name>Review</name>
				<transitions>${defaults
					.map(
						(value, index) =>
							`<transition><name>t${index}</name><target>end</target>${
								value === undefined
									? ''
									: `<default>${value}</default>`
							}</transition>`
					)
					.join('')}</transitions>
			</task>
			<state><name>end</name></state>
		</workflow-definition>`)
			.filter(({type}) => type === 'transition')
			.map(({data}) => data.defaultEdge);

	it('Picks the one that the engine follows', () => {
		expect(getDefaults(undefined)).toEqual([true]);
		expect(getDefaults(undefined, undefined)).toEqual([false, true]);
		expect(getDefaults(undefined, 'false')).toEqual([true, false]);
		expect(getDefaults(undefined, 'true')).toEqual([false, true]);
	});

	it('Keeps every written value, so that saving changes none', () => {
		expect(getDefaults('true', undefined)).toEqual([true, true]);
		expect(getDefaults('false', 'false')).toEqual([false, false]);
	});
});
