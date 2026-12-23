/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {DEFAULT_LANGUAGE, DEFAULT_ROLE_TYPE} from './constants';

export function parseActions(node) {
	const actions = {};

	node.actions.forEach((item) => {
		actions.name = parseProperty(actions, item, 'name');
		actions.description = parseProperty(actions, item, 'description');
		actions.executionType = parseProperty(actions, item, 'execution-type');
		actions.priority = parseProperty(actions, item, 'priority');
		actions.script = parseProperty(actions, item, 'script');
		actions.scriptLanguage = parseProperty(
			actions,
			item,
			'script-language'
		);
	});

	return actions;
}

function isRoleById(keys) {
	return keys.includes('role-id');
}

function isUserById(user) {
	return user['user-id'];
}

function parseRoleId(value) {
	const roleId = parseInt(value, 10);

	return Number.isNaN(roleId) ? undefined : roleId;
}

export function parseAssignments(node) {
	const assignments = {};
	const autoCreateValues = [];
	const roleNames = [];
	const roleTypes = [];
	const typeUser = isUserById(node.assignments[0])
		? 'user-id'
		: Object.keys(node.assignments[0])[0];
	const users = [];

	node.assignments.forEach((item) => {
		const itemKeys = Object.keys(item);

		if (itemKeys.includes('resource-action')) {
			assignments.assignmentType = ['resourceActions'];
			assignments.resourceAction = []
				.concat(item['resource-action'])
				.join(', ');
		}
		else if (isRoleById(itemKeys)) {
			assignments.assignmentType = ['roleId'];
			assignments.roleId = parseRoleId(item['role-id']);
			assignments.roleType = item['role-type']?.[0];
		}
		else if (
			itemKeys.includes('role-type') ||
			itemKeys.includes('name')
		) {
			assignments.assignmentType = ['roleType'];
			autoCreateValues.push(item['auto-create']);
			roleNames.push(item.name);
			roleTypes.push(item['role-type'] ?? [DEFAULT_ROLE_TYPE]);
		}
		else if (itemKeys.includes('script')) {
			assignments.assignmentType = ['scriptedAssignment'];
			assignments.script = [item.script];
			assignments.scriptLanguage = item['script-language'];
		}
		else if (itemKeys.includes('user')) {
			assignments.assignmentType = ['user'];
		}
		else if (isUserById(item)) {
			assignments.assignmentType = ['user'];
			users.push(item['user-id']);
		}
		else if (itemKeys.includes('email-address')) {
			assignments.assignmentType = ['user'];
			users.push(item['email-address']);
		}
		else if (itemKeys.includes('screen-name')) {
			assignments.assignmentType = ['user'];
			users.push(item['screen-name']);
		}
	});

	if (users.length) {
		if (typeUser === 'email-address') {
			assignments.emailAddress = users;
		}
		if (typeUser === 'user-id') {
			assignments.userId = users;
		}
		if (typeUser === 'screen-name') {
			assignments.screenName = users;
		}
	}

	if (assignments.assignmentType[0] === 'roleType') {
		assignments.autoCreate = autoCreateValues[0];
		assignments.roleName = roleNames[0];
		assignments.roleType = roleTypes[0];
	}

	return assignments;
}

export function parseReassignments(node) {
	const assignments = {};

	node.assignments.forEach((item) => {
		if (item['resource-actions']) {
			assignments.assignmentType = ['resourceActions'];
			assignments.resourceAction = item['resource-actions']
				.map((resourceActions) => resourceActions['resource-action'])
				.join(', ');
		}
		else if (item['roles']) {
			if (isRoleById(Object.keys(item['roles'][0]['role'] ?? {}))) {
				assignments.assignmentType = ['roleId'];
				assignments.roleId = parseRoleId(
					item['roles'][0]['role']?.['role-id']
				);
				assignments.roleType = item['roles'][0]['role']?.['role-type'];
			}
			else {
				assignments.assignmentType = ['roleType'];

				assignments.autoCreate = [];
				assignments.roleName = [];
				assignments.roleType = [];

				for (let index = 0; index < item['roles']?.length; index++) {
					assignments.autoCreate.push(
						item['roles'][index]?.['role']?.['auto-create']
					);
					assignments.roleName.push(
						item['roles'][index]?.['role']?.['name']
					);
					assignments.roleType.push(
						item['roles'][index]?.['role']?.['role-type'] ??
							DEFAULT_ROLE_TYPE
					);
				}
			}
		}
		else if (item['scripted-assignment']) {
			assignments.assignmentType = ['scriptedAssignment'];
			assignments.script = [item['scripted-assignment'][0].script];
			assignments.scriptLanguage =
				item['scripted-assignment'][1]['script-language'];
		}
		else if (item['user'] !== undefined) {
			assignments.assignmentType = ['user'];

			const emailAddress = [];
			const screenName = [];
			const userId = [];

			for (const user of item['user']) {
				if (isUserById(user)) {
					userId.push(user['user-id']);
				}
				else if (user['email-address']) {
					emailAddress.push(user['email-address']);
				}
				else if (user['screen-name']) {
					screenName.push(user['screen-name']);
				}
			}

			if (emailAddress.length) {
				assignments.emailAddress = emailAddress;
			}

			if (screenName.length) {
				assignments.screenName = screenName;
			}

			if (userId.length) {
				assignments.userId = userId;
			}
		}
	});

	return assignments;
}

const getChildren = (element, tagName) =>
	Array.from(element.children).filter((child) => child.tagName === tagName);

const getChildTexts = (elements, tagName) =>
	elements.map((element) => getChildren(element, tagName)[0]?.textContent);

// Every <recipients> has its own reception type, so read them one by one.

function readRecipients(notificationElement) {
	const recipients = [];

	getChildren(notificationElement, 'recipients').forEach((element) => {
		const receptionType = element.getAttribute('receptionType');

		const add = (recipient) =>
			recipients.push({
				...recipient,
				...(receptionType && {receptionType: [receptionType]}),
			});

		const roles = Array.from(element.querySelectorAll('role'));
		const [script] = getChildren(element, 'scripted-recipient');
		const users = getChildren(element, 'user');

		if (getChildren(element, 'assignees').length) {
			add({assignmentType: ['taskAssignees']});
		}

		if (users.length) {
			const [key, tagName] =
				[
					['userId', 'user-id'],
					['emailAddress', 'email-address'],
					['screenName', 'screen-name'],
				].find(([, tagName]) =>
					getChildTexts(users, tagName).some(Boolean)
				) || [];

			add({
				assignmentType: ['user'],
				...(key && {
					[key]: getChildTexts(users, tagName).filter(Boolean),
				}),
			});
		}

		if (roles.length) {
			const [roleId] = getChildTexts(roles, 'role-id').filter(Boolean);
			const roleTypes = getChildTexts(roles, 'role-type');

			if (roleId) {
				add({
					assignmentType: ['roleId'],
					roleId,
					roleType: roleTypes[0],
				});
			}
			else {
				const autoCreate = getChildTexts(roles, 'auto-create');

				add({
					assignmentType: ['roleType'],
					autoCreate: autoCreate.some(Boolean)
						? autoCreate
						: undefined,
					roleName: getChildTexts(roles, 'name'),
					roleType: roleTypes.map(
						(roleType) => roleType || DEFAULT_ROLE_TYPE
					),
				});
			}
		}

		if (script) {
			add({
				assignmentType: ['scriptedRecipient'],
				script: getChildTexts([script], 'script'),
				scriptLanguage: [
					getChildTexts([script], 'script-language')[0] ||
						DEFAULT_LANGUAGE,
				],
			});
		}

		if (
			!element.children.length ||
			getChildren(element, 'address').length === element.children.length
		) {
			add({assignmentType: ['none']});
		}
	});

	// No <recipients> in the XML: keep it that way on save.

	return recipients.length ? recipients : [{}];
}

export function parseNotifications(node) {
	const notifications = {notificationTypes: [], recipients: []};

	if (node.nodeName !== 'timer-notification') {
		node.notifications.forEach((item) => {
			notifications.executionType = parseProperty(
				notifications,
				item,
				'execution-type'
			);
		});
	}

	node.notifications.forEach((item, index) => {
		notifications.description = parseProperty(
			notifications,
			item,
			'description'
		);

		notifications.name = parseProperty(notifications, item, 'name');

		let notificationTypes = parseProperty(
			notifications,
			item,
			'notification-type'
		);

		if (Array.isArray(notificationTypes[0])) {
			const typeArray = [];
			notificationTypes[0].forEach((type) => {
				typeArray.push({notificationType: type});
			});

			notificationTypes = typeArray;
		}
		else {
			notificationTypes = [{notificationType: notificationTypes[0]}];
		}

		notifications.notificationTypes[index] = notificationTypes;

		notifications.template = parseProperty(notifications, item, 'template');
		notifications.templateLanguage = parseProperty(
			notifications,
			item,
			'template-language'
		);

		notifications.recipients[index] = readRecipients(
			node.notificationElements[index]
		);
	});

	return notifications;
}

function parseProperty(data, item, property) {
	let newProperty = property;

	if (property === 'execution-type') {
		newProperty = 'executionType';
	}
	else if (property === 'script-language') {
		newProperty = 'scriptLanguage';
	}
	else if (property === 'template-language') {
		newProperty = 'templateLanguage';
	}
	if (Array.isArray(data[newProperty])) {
		data[newProperty].push(item[property]);

		return data[newProperty];
	}

	return new Array(item[property]);
}

export function parseTimers(node) {
	const taskTimers = {};
	taskTimers.delay = [];
	taskTimers.reassignments = [];
	taskTimers.timerActions = [];
	taskTimers.timerNotifications = [];

	node.taskTimers.forEach((item, index) => {
		taskTimers.delay.push({
			duration: node.taskTimers[index].duration,
			scale: node.taskTimers[index].scale,
		});
		taskTimers.reassignments.push(
			node.taskTimers[index]['reassignments']
				? parseReassignments({
						assignments: node.taskTimers[index]['reassignments'],
					})
				: {}
		);
		taskTimers.timerActions.push(
			node.taskTimers[index]['timer-action']
				? parseActions({
						actions: node.taskTimers[index]['timer-action'],
					})
				: {}
		);
		taskTimers.timerNotifications.push(
			node.taskTimers[index]['timer-notification']
				? parseNotifications({
						nodeName: 'timer-notification',
						notificationElements: Array.from(
							node.taskTimerElements[index].querySelectorAll(
								'timer-notification'
							)
						),
						notifications:
							node.taskTimers[index]['timer-notification'],
					})
				: {}
		);
		taskTimers.name = parseProperty(taskTimers, item, 'name');
		taskTimers.description = parseProperty(taskTimers, item, 'description');
		taskTimers.blocking = parseProperty(taskTimers, item, 'blocking');
	});

	return taskTimers;
}
