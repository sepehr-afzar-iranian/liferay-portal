/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

const getRecipientType = (assignments) => {
	if (!assignments || !assignments.assignmentType) {
		return 'assetCreator';
	}

	return assignments.assignmentType?.[0] === 'user' &&
		!Object.keys(assignments).includes('emailAddress') &&
		!Object.keys(assignments).includes('screenName') &&
		!Object.keys(assignments).includes('userId')
		? 'assetCreator'
		: assignments.assignmentType?.[0] === 'roleId'
		? 'role'
		: assignments.assignmentType?.[0];
};

const LISTED_NOTIFICATION_TYPES = ['email', 'user-notification'];

const hasUnlistedNotificationTypes = (notificationTypes) =>
	(notificationTypes || []).some(
		({notificationType}) =>
			!LISTED_NOTIFICATION_TYPES.includes(notificationType)
	);

// The schema has more types than the designer lists; keep those as they are.

const getNotificationTypes = (previousTypes, email, userNotification) => {
	const previous = (previousTypes || []).map(
		({notificationType}) => notificationType
	);
	const selected = LISTED_NOTIFICATION_TYPES.filter(
		(type, index) => [email, userNotification][index]
	);

	return previous
		.filter(
			(type) =>
				!LISTED_NOTIFICATION_TYPES.includes(type) ||
				selected.includes(type)
		)
		.concat(selected.filter((type) => !previous.includes(type)))
		.map((notificationType) => ({notificationType}));
};

// Replaces who is notified, but not how (receptionType: to, cc or bcc).

const replaceRecipient = (previousRecipient, recipient) => ({
	...(previousRecipient?.receptionType && {
		receptionType: previousRecipient.receptionType,
	}),
	...recipient,
});

export {
	getNotificationTypes,
	getRecipientType,
	hasUnlistedNotificationTypes,
	replaceRecipient,
};
