/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	retrieveRole,
	retrieveUser,
	retrieveUsersBy,
} from '../../util/fetchUtil';

// The property a user reference is stored by. Users that could not be looked
// up only carry that one, so take the first one every user has.

export const getUserKey = (users) =>
	['emailAddress', 'screenName', 'userId'].find((key) =>
		users.every((user) => user[key])
	);

export const hasUser = (sections) =>
	!!sections?.some((section) => getUserKey([section]));

/**
 * Builds the user reference stored on an assignment or a recipient. Sections
 * without a user are left out; with no user at all it is the asset creator.
 */
export function toUserReference(sections) {
	const users = sections.filter((section) => getUserKey([section]));

	if (!users.length) {
		return {assignmentType: ['user']};
	}

	const key = getUserKey(users);

	return {
		assignmentType: ['user'],
		[key]: users.map((user) => user[key]),
		sectionsData: users,
	};
}

/**
 * Resolves to a function that fills in the sections of the users that were
 * found. A failed lookup leaves a section, and its stored identifier, as is.
 */
export function lookUpUsers(key, values) {
	const request =
		key === 'userId'
			? Promise.all(
					values.map((userId) =>
						retrieveUser(userId)
							.then((response) => response.json())
							.catch(() => ({}))
					)
			  )
			: retrieveUsersBy(
					key === 'screenName' ? 'alternateName' : key,
					values
			  )
					.then((response) => response.json())
					.then(({items = []}) => items);

	return request
		.catch(() => [])
		.then((items) => {
			const users = items
				.filter(({id, name}) => id && name)
				.map(({alternateName, emailAddress, id, name}) => ({
					emailAddress,
					name,
					screenName: alternateName,
					userId: id,
				}));

			return (sections) =>
				sections.map((section) => ({
					...section,
					...users.find(
						(user) =>
							String(user[key]).toLowerCase() ===
							String(section[key]).toLowerCase()
					),
				}));
		});
}

/**
 * Shows the stored identifiers of a role or user reference until the lookup
 * replaces them. `updateReference` takes a function of the current reference,
 * which the user may have edited by the time the reply arrives.
 */
export function populateSectionsData(reference, updateReference) {
	const type = reference.assignmentType?.[0];

	if (type === 'roleId') {
		const {roleId, roleType} = reference;

		reference.sectionsData = {id: roleId, name: String(roleId), roleType};

		retrieveRole(roleId)
			.then((response) => response.json())
			.then(({id, name, roleType}) => {
				if (id && name) {
					updateReference((current) =>
						String(current?.roleId) === String(roleId)
							? {...current, sectionsData: {id, name, roleType}}
							: current
					);
				}
			})
			.catch(() => {});
	}
	else if (type === 'user') {
		const key = getUserKey([reference]);

		if (!key) {
			return;
		}

		reference.sectionsData = reference[key].map((value, index) => ({
			identifier: `${Date.now()}-${index}`,
			[key]: value,
			name: String(value),
		}));

		lookUpUsers(key, reference[key]).then((resolve) =>
			updateReference((current) =>
				Array.isArray(current?.sectionsData)
					? {...current, sectionsData: resolve(current.sectionsData)}
					: current
			)
		);
	}
}
