/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {fetch} from 'frontend-js-web';

import {contextUrl} from '../constants';

// Only the 7.3 role and user endpoints: /roles, /roles/{id},
// /user-accounts and /user-accounts/{id}.

export const userBaseURL = '/o/headless-admin-user/v1.0';

export const HEADERS = {
	Accept: 'application/json',
	'Content-Type': 'application/json',
	'x-csrf-token': Liferay.authToken,
};

function get(path) {
	return fetch(
		`${window.location.origin}${contextUrl}${userBaseURL}${path}`,
		{
			headers: HEADERS,
			method: 'GET',
		}
	);
}

export function retrieveRole(roleId) {
	return get(`/roles/${roleId}`);
}

// 7.3 has no roleType filter on /roles; callers filter client-side.

export function retrieveRoles() {
	return get('/roles?pageSize=-1');
}

export function retrieveUser(userId) {
	return get(`/user-accounts/${userId}`);
}

export function retrieveUsersBy(filterType, keywords) {
	const filter = keywords
		.map((keyword) => `${filterType} eq '${keyword.replace(/'/g, "''")}'`)
		.join(' or ');

	return get(
		`/user-accounts?filter=${encodeURIComponent(filter)}&pageSize=${
			keywords.length
		}`
	);
}
