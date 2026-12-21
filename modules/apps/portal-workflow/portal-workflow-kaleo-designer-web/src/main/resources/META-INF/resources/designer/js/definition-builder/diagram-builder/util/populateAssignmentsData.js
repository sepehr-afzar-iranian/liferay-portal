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

const toSection = (user, index) => ({
	emailAddress: user.emailAddress,
	identifier: `${Date.now()}-${index}`,
	name: user.name,
	screenName: user.alternateName,
	userId: user.id,
});

// A failed lookup (404, 403) never drops a stored identifier: the user stays
// in sectionsData, shown by its stored value.

const toUnresolvedSection = (key, value, index) => ({
	identifier: `${Date.now()}-${index}`,
	name: String(value),
	[key]: value,
});

const verifySectionsData = (
	initialElements,
	sectionsData,
	setElements,
	taskNode
) => {
	taskNode.data.assignments.sectionsData = sectionsData;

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
					users.map((user, index) =>
						user.id
							? toSection(user, index)
							: toUnresolvedSection(
									'userId',
									taskNode.data.assignments.userId[index],
									index
							  )
					),
					setElements,
					taskNode
				)
			);
		}
		else if (assignmentType === 'user') {
			const key = ['emailAddress', 'screenName'].find(
				(property) => taskNode.data.assignments[property]
			);
			const storedValues = [].concat(
				taskNode.data.assignments[key] || []
			);
			const field = key === 'screenName' ? 'alternateName' : key;

			retrieveUsersBy(field, storedValues)
				.then((response) => response.json())
				.then(({items = []}) =>
					verifySectionsData(
						initialElements,
						storedValues.map((value, index) => {
							const item = items.find(
								(item) =>
									String(item[field]).toLowerCase() ===
									String(value).toLowerCase()
							);

							return item
								? toSection(item, index)
								: toUnresolvedSection(key, value, index);
						}),
						setElements,
						taskNode
					)
				);
		}
	}
};

export default populateAssignmentsData;
