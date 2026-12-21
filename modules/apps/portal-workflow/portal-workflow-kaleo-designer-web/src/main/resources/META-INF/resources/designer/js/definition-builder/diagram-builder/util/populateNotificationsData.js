/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {populateSectionsData} from './lookup';

const populateRecipients = (notifications, updateNotifications) => {
	notifications?.recipients?.forEach(([recipient], index) =>
		populateSectionsData(recipient, (update) =>
			updateNotifications((current) => ({
				...current,
				recipients: current.recipients?.map(
					(recipients, currentIndex) => {
						if (currentIndex !== index) {
							return recipients;
						}

						// The timers section stores a recipient without its array.

						return Array.isArray(recipients)
							? recipients.map(update)
							: update(recipients);
					}
				),
			}))
		)
	);
};

const populateNotificationsData = (initialElements, setElements) => {
	initialElements.forEach(({data, id}) => {
		const updateData = (update) =>
			setElements((elements) =>
				elements.map((element) =>
					element.id === id
						? {...element, data: update(element.data)}
						: element
				)
			);

		populateRecipients(data.notifications, (update) =>
			updateData((data) =>
				data.notifications
					? {...data, notifications: update(data.notifications)}
					: data
			)
		);

		data.taskTimers?.timerNotifications.forEach(
			(timerNotifications, index) =>
				populateRecipients(timerNotifications, (update) =>
					updateData((data) =>
						data.taskTimers?.timerNotifications[index]?.recipients
							? {
									...data,
									taskTimers: {
										...data.taskTimers,
										timerNotifications: data.taskTimers.timerNotifications.map(
											(current, currentIndex) =>
												currentIndex === index
													? update(current)
													: current
										),
									},
							  }
							: data
					)
				)
		);
	});
};

export default populateNotificationsData;
