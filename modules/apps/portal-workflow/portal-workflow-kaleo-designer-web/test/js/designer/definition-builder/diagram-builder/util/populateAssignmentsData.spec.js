/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {wait} from '@testing-library/react';
import * as frontendJSWebModule from 'frontend-js-web';

import populateAssignmentsData from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/util/populateAssignmentsData';
import {xmlNamespace} from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/constants';
import {serializeDefinition} from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import DeserializeUtil from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {
	foundUserAccounts,
	getSectionData,
	getUserReferencesDefinition,
	mockUserAccountsFetch,
} from '../../../../../utils/userAccounts';
import {getReviewTaskDefinitionWithReference} from '../../../../../utils/workflowDefinition';

describe('Populating the assignments of a task assigned to users', () => {
	const fetchSpy = mockUserAccountsFetch();

	afterAll(() => {
		fetchSpy.mockRestore();
	});

	it('Fetches each user by ID and keeps the users it cannot find, shown by their stored ID', async () => {
		const deserializeUtil = new DeserializeUtil(
			getUserReferencesDefinition()
		);

		let elements = deserializeUtil.getElements();

		const setElements = jest.fn((update) => {
			elements = update(elements);
		});

		populateAssignmentsData(elements, setElements);

		await wait(() => {
			expect(setElements).toHaveBeenCalledTimes(1);
		});

		const task = elements.find((element) => element.id === 'Review');

		// Stored order: 1, 10, 99 (not found), 5.

		expect(task.data.assignments.sectionsData).toEqual([
			expect.objectContaining(getSectionData(foundUserAccounts[0])),
			expect.objectContaining(getSectionData(foundUserAccounts[1])),
			expect.objectContaining({name: '99', userId: '99'}),
			expect.objectContaining(getSectionData(foundUserAccounts[2])),
		]);
	});
});

describe('Populating the assignments of a task assigned to a role', () => {
	it('assignsRoleById: fetches the role by ID and keeps the ID, without any external reference code', async () => {
		const fetchSpy = jest
			.spyOn(frontendJSWebModule, 'fetch')
			.mockImplementation((url) =>
				Promise.resolve({
					json: async () =>
						url.endsWith('/roles/20')
							? {id: 20, name: 'Reviewers', roleType: 'regular'}
							: {},
				})
			);

		const deserializeUtil = new DeserializeUtil(
			getReviewTaskDefinitionWithReference(
				'<roles><role><role-id>20</role-id></role></roles>'
			)
		);

		let elements = deserializeUtil.getElements();
		const setElements = jest.fn((update) => {
			elements = update(elements);
		});

		populateAssignmentsData(elements, setElements);

		await wait(() => {
			expect(setElements).toHaveBeenCalledTimes(1);
		});

		const {assignments} = elements.find(({id}) => id === 'Review').data;

		expect(assignments.roleId).toBe(20);
		expect(assignments.sectionsData).toEqual({
			id: 20,
			name: 'Reviewers',
			roleType: 'regular',
		});
		expect(JSON.stringify(assignments)).not.toContain('ExternalReference');

		fetchSpy.mockRestore();
	});
});

describe('Populating the assignments of a task whose user lookup fails', () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	[
		['userId', '<user><user-id>99</user-id></user>', ['99']],
		[
			'emailAddress',
			'<user><email-address>nobody@liferay.com</email-address></user>',
			['nobody@liferay.com'],
		],
		[
			'screenName',
			'<user><screen-name>nobody</screen-name></user>',
			['nobody'],
		],
	].forEach(([property, userXML, expected]) => {
		it(`Keeps the stored ${property} when no user is found`, async () => {
			jest.spyOn(frontendJSWebModule, 'fetch').mockImplementation(() =>
				Promise.resolve({
					json: async () => ({items: [], status: 'NOT_FOUND'}),
				})
			);

			const deserializeUtil = new DeserializeUtil(
				getReviewTaskDefinitionWithReference(userXML)
			);
			let elements = deserializeUtil.getElements();
			const setElements = jest.fn((update) => {
				elements = update(elements);
			});

			populateAssignmentsData(elements, setElements);

			await wait(() => {
				expect(setElements).toHaveBeenCalledTimes(1);
			});

			const {assignments} = elements.find(({id}) => id === 'Review').data;

			expect(assignments[property].map(String)).toEqual(expected);

			// The stored user is still serialized, not turned into asset creator.

			expect(
				serializeDefinition(
					xmlNamespace,
					deserializeUtil.getMetadata(),
					elements.filter(({type}) => type !== 'transition'),
					elements.filter(({type}) => type === 'transition')
				)
			).toContain(
				userXML.replace(/^<user>/, '').replace(/<\/user>$/, '')
			);
		});
	});
});
