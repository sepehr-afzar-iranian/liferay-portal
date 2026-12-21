/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {wait} from '@testing-library/react';

import populateNotificationsData from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/util/populateNotificationsData';
import DeserializeUtil from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {
	foundUserAccounts,
	getSectionData,
	getUserReferencesDefinition,
	mockUserAccountsFetch,
} from '../../../../../utils/userAccounts';

describe('Populating the notifications of a task that notifies users', () => {
	const fetchSpy = mockUserAccountsFetch();

	afterAll(() => {
		fetchSpy.mockRestore();
	});

	it('Fetches the recipients of the notification and of the timer notification by ID and keeps those it cannot find', async () => {
		const deserializeUtil = new DeserializeUtil(
			getUserReferencesDefinition()
		);

		let elements = deserializeUtil.getElements();

		const setElements = jest.fn((update) => {
			elements = update(elements);
		});

		populateNotificationsData(elements, setElements);

		await wait(() => {
			expect(setElements).toHaveBeenCalledTimes(2);
		});

		const task = elements.find((element) => element.id === 'Review');

		// Stored order: 1, 10, 99 (not found), 5.

		const sectionsData = [
			expect.objectContaining(getSectionData(foundUserAccounts[0])),
			expect.objectContaining(getSectionData(foundUserAccounts[1])),
			expect.objectContaining({name: '99', userId: '99'}),
			expect.objectContaining(getSectionData(foundUserAccounts[2])),
		];

		expect(task.data.notifications.recipients[0][0].sectionsData).toEqual(
			sectionsData
		);
		expect(
			task.data.taskTimers.timerNotifications[0].recipients[0][0]
				.sectionsData
		).toEqual(sectionsData);
	});
});
