/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import * as frontendJSWebModule from 'frontend-js-web';

import {
	getReviewTaskDefinitionWithReference,
	getUsersXML,
} from './workflowDefinition';

const NOT_FOUND = {status: 'NOT_FOUND'};

function getUserAccount(id) {
	return {
		alternateName: `user${id}`,
		emailAddress: `user${id}@liferay.com`,
		id,
		name: `User ${id}`,
	};
}

export const foundUserAccounts = [
	getUserAccount(1),
	getUserAccount(10),
	getUserAccount(5),
];

export function getSectionData({alternateName, emailAddress, id, name}) {
	return {emailAddress, name, screenName: alternateName, userId: id};
}

// User 99 does not exist: the server answers NOT_FOUND and it is kept unresolved.

export function getUserReferencesDefinition() {
	return getReviewTaskDefinitionWithReference(
		getUsersXML([{id: 1}, {id: 10}, {id: 99}, {id: 5}])
	);
}

export function mockUserAccountsFetch() {
	return jest
		.spyOn(frontendJSWebModule, 'fetch')
		.mockImplementation((url) => {
			const userAccount = foundUserAccounts.find(({id}) =>
				url.endsWith(`/user-accounts/${id}`)
			);

			return Promise.resolve({
				json: async () => userAccount || NOT_FOUND,
			});
		});
}
