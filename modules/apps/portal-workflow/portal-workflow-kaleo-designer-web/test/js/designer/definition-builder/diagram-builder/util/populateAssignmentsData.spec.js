/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {wait} from '@testing-library/react';
import * as frontendJSWebModule from 'frontend-js-web';

import populateAssignmentsData from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/util/populateAssignmentsData';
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

	it('Fetches each user by ID and drops the users it cannot find', async () => {
		const deserializeUtil = new DeserializeUtil(
			getUserReferencesDefinition()
		);

		const elements = deserializeUtil.getElements();

		const setElements = jest.fn();

		populateAssignmentsData(elements, setElements, jest.fn());

		await wait(() => {
			expect(setElements).toHaveBeenCalledTimes(1);
		});

		const task = elements.find((element) => element.id === 'Review');

		expect(task.data.assignments.sectionsData).toEqual(
			foundUserAccounts.map((userAccount) =>
				expect.objectContaining(getSectionData(userAccount))
			)
		);
	});
});

describe('Populating the assignments of a task assigned to a role', () => {
	it('Fetches the role by ID and keeps the ID, without any external reference code', async () => {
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

		const elements = deserializeUtil.getElements();
		const setElements = jest.fn();

		populateAssignmentsData(elements, setElements, jest.fn());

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
