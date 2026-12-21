/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	retrieveRole,
	retrieveUser,
	retrieveUsersBy,
} from '../../util/fetchUtil';
import {getAssignmentType} from '../components/sidebar/sections/assignments/utils';

const getStoredUsers = (assignments) => {
	const key = ['emailAddress', 'screenName', 'userId'].find(
		(property) => assignments[property]
	);

	return (key ? assignments[key] : []).map((value, index) => ({
		identifier: `${Date.now()}-${index}`,
		[key]: value,
	}));
};

// A failed lookup (404, 403) never drops the stored identifiers: they are
// kept as they are and shown unresolved.

const verifySectionsData = (
	initialElements,
	sectionsData,
	setElements,
	taskNode
) => {
	taskNode.data.assignments.sectionsData = sectionsData.length
		? sectionsData
		: getStoredUsers(taskNode.data.assignments);

	const nodeIndex = initialElements.findIndex(
		(element) => element.id === taskNode.id
	);

	initialElements[nodeIndex] = taskNode;

	setElements([...initialElements]);
};

const populateAssignmentsData = (initialElements, setElements) => {
	const taskNodes = initialElements.filter((item) => item.type === 'task');

	for (let index = 0; index < taskNodes.length; index++) {
		const taskNode = taskNodes[index];

		const assignmentType = getAssignmentType(taskNode.data.assignments);

		if (assignmentType === 'roleId') {
			retrieveRole(taskNode.data.assignments.roleId)
				.then((response) => response.json())
				.then((response) => {
					taskNode.data.assignments.sectionsData = {
						id: response.id,
						name: response.name,
						roleType: response.roleType,
					};

					const nodeIndex = initialElements.findIndex(
						(element) => element.id === taskNode.id
					);

					initialElements[nodeIndex] = taskNode;

					setElements([...initialElements]);
				});
		}
		else if (
			assignmentType === 'user' &&
			taskNode.data.assignments.userId
		) {
			Promise.all(
				taskNode.data.assignments.userId.map((userId) =>
					retrieveUser(userId).then((response) => response.json())
				)
			).then((users) =>
				verifySectionsData(
					initialElements,
					users
						.filter((user) => user.id)
						.map((user, index) => ({
							emailAddress: user.emailAddress,
							identifier: `${Date.now()}-${index}`,
							name: user.name,
							screenName: user.alternateName,
							userId: user.id,
						})),
					setElements,
					taskNode
				)
			);
		}
		else if (assignmentType === 'user') {
			const sectionsData = [];

			let filterTypeRetrieveUsersBy = Object.keys(
				taskNode.data.assignments
			)[1];
			const keywordRetrieveUsersBy = Object.values(
				taskNode.data.assignments
			)[1];

			if (filterTypeRetrieveUsersBy === 'screenName') {
				filterTypeRetrieveUsersBy = 'alternateName';
			}

			retrieveUsersBy(filterTypeRetrieveUsersBy, keywordRetrieveUsersBy)
				.then((response) => response.json())
				.then(({items}) => {
					items.forEach((item, index) => {
						sectionsData.push({
							emailAddress: item.emailAddress,
							identifier: `${Date.now()}-${index}`,
							name: item.name,
							screenName: item.alternateName,
							userId: item.id,
						});
					});
				})
				.then(() =>
					verifySectionsData(
						initialElements,
						sectionsData,
							setElements,
						taskNode
					)
				);
		}
	}
};

export default populateAssignmentsData;
