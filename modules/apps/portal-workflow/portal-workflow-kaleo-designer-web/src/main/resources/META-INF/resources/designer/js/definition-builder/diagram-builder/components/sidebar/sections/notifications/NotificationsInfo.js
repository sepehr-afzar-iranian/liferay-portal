/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import PropTypes from 'prop-types';
import React, {useContext, useEffect, useRef, useState} from 'react';

import {DiagramBuilderContext} from '../../../../DiagramBuilderContext';
import {toUserReference} from '../../../../util/lookup';
import SidebarPanel from '../../SidebarPanel';
import BaseNotificationsInfo from '../shared-components/BaseNotificationsInfo';
import {
	getNotificationTypes,
	getRecipientType,
	hasUnlistedNotificationTypes,
	replaceRecipient,
} from './utils';

let executionTypeOptions = [
	{
		label: Liferay.Language.get('on-entry'),
		value: 'onEntry',
	},
	{
		label: Liferay.Language.get('on-exit'),
		value: 'onExit',
	},
];

const NotificationsInfo = ({
	identifier,
	index: notificationIndex,
	sectionsLength,
	setSections,
	...restProps
}) => {
	const {selectedItem, setSelectedItem} = useContext(DiagramBuilderContext);

	const [executionType, setExecutionType] = useState(
		selectedItem.data.notifications?.executionType?.[notificationIndex] ||
			(selectedItem.type === 'task' ? 'onAssignment' : 'onEntry')
	);

	const [internalSections, setInternalSections] = useState([
		{identifier: `${Date.now()}-0`},
	]);

	const [notificationDescription, setNotificationDescription] = useState(
		selectedItem.data.notifications?.description?.[notificationIndex] || ''
	);

	const [notificationName, setNotificationName] = useState(
		selectedItem.data.notifications?.name?.[notificationIndex] || ''
	);

	const [notificationTypeEmail, setNotificationTypeEmail] = useState(
		selectedItem.data.notifications?.notificationTypes?.[
			notificationIndex
		]?.some((value) => value.notificationType === 'email') || false
	);

	const [
		notificationTypeUserNotification,
		setNotificationTypeUserNotification,
	] = useState(
		selectedItem.data.notifications?.notificationTypes?.[
			notificationIndex
		]?.some((value) => value.notificationType === 'user-notification') ||
			false
	);

	const notificationTypesOptions = [
		{
			children: [
				{
					checked: notificationTypeEmail,
					label: Liferay.Language.get('email'),
					type: 'checkbox',
					value: 'email',
				},
				{
					checked: notificationTypeUserNotification,
					label: Liferay.Language.get('user-notification'),
					type: 'checkbox',
					value: 'userNotification',
				},
			],
			label: '',
			value: 'notificationTypes',
		},
	];

	const [items, setItems] = useState(notificationTypesOptions);

	let recipientTypeHolder;

	if (
		selectedItem.data.notifications?.recipients?.[notificationIndex]
			?.length !== 0
	) {
		if (
			!selectedItem.data.notifications?.recipients?.[
				notificationIndex
			]?.[0]
		) {
			recipientTypeHolder = getRecipientType(
				selectedItem.data.notifications?.recipients?.[notificationIndex]
			);
		}
		else {
			recipientTypeHolder = getRecipientType(
				selectedItem.data.notifications?.recipients?.[
					notificationIndex
				][0]
			);
		}
	}
	else {
		recipientTypeHolder = 'assetCreator';
	}

	const [recipientType, setRecipientType] = useState(recipientTypeHolder);

	const [template, setTemplate] = useState(
		selectedItem.data.notifications?.template?.[notificationIndex] || ''
	);

	const [templateLanguage, setTemplateLanguage] = useState(
		selectedItem.data.notifications?.templateLanguage?.[
			notificationIndex
		] || 'freemarker'
	);

	const deleteSection = () => {
		setSections((prevSections) => {
			const newSections = prevSections.filter(
				(prevSection) => prevSection.identifier !== identifier
			);

			updateSelectedItem(newSections, notificationIndex);

			return newSections;
		});
	};

	const updateRecipient = (getRecipient) => {
		setSelectedItem((previousItem) => {
			const recipients = [...previousItem.data.notifications.recipients];

			const [recipient, ...others] = recipients[notificationIndex] || [];

			// The panel only shows the first recipient, so keep the others.

			recipients[notificationIndex] = [
				getRecipient(recipient),
				...others,
			];

			return {
				...previousItem,
				data: {
					...previousItem.data,
					notifications: {
						...previousItem.data.notifications,
						recipients,
					},
				},
			};
		});
	};

	const roleRecipientUpdateSelectedItem = (role) => {
		updateRecipient((recipient) =>
			replaceRecipient(recipient, {
				assignmentType: ['roleId'],
				roleId: role.id,
				roleType: role.roleType,
				sectionsData: {
					id: role.id,
					name: role.name,
					roleType: role.roleType,
				},
			})
		);
	};

	const roleTypeRecipientUpdateSelectedItem = (values) => {
		updateRecipient((recipient) =>
			replaceRecipient(recipient, {
				assignmentType: ['roleType'],
				autoCreate: values.map(({autoCreate}) => autoCreate),
				roleName: values.map(({roleName}) => roleName),
				roleType: values.map(({roleType}) => roleType),
			})
		);
	};

	const scriptedRecipientUpdateSelectedItem = (script, scriptLanguage) => {
		updateRecipient((recipient) =>
			replaceRecipient(recipient, {
				assignmentType: ['scriptedRecipient'],
				script: [script],
				scriptLanguage: [].concat(scriptLanguage),
			})
		);
	};

	const notificationTypes =
		selectedItem.data.notifications?.notificationTypes?.[notificationIndex];

	const updateNotificationType = () => {
		updateNotificationInfo({
			description: notificationDescription,
			executionType,
			name: notificationName,
			notificationTypes: getNotificationTypes(
				notificationTypes,
				notificationTypeEmail,
				notificationTypeUserNotification
			),
			template,
			templateLanguage,
		});
	};

	const updateSelectedItem = (values, deletedIndex) => {
		setSelectedItem((previousItem) => {
			const recipients = (
				previousItem.data.notifications?.recipients || []
			).filter((_, index) => index !== deletedIndex);

			// Unfinished sections have no name yet; they keep their place, so
			// that the recipients line up, and the serializer skips them.

			const notifications = values.some(({name}) => name !== undefined)
				? {
						description: values.map(({description}) => description),
						executionType: values.map(
							({executionType}) => executionType
						),
						name: values.map(({name}) => name),
						notificationTypes: values.map(
							({notificationTypes}) => notificationTypes
						),
						recipients: values.map(
							(_, index) =>
								recipients[index] || [
									{assignmentType: ['user']},
								]
						),
						template: values.map(({template}) => template),
						templateLanguage: values.map(
							({templateLanguage}) => templateLanguage
						),
				  }
				: null;

			return {
				...previousItem,
				data: {...previousItem.data, notifications},
			};
		});
	};

	const updateNotificationInfo = (item) => {
		if (
			item.name.trim() &&
			item.template.trim() &&
			item.notificationTypes.length
		) {
			setSections((prev) => {
				prev[notificationIndex] = {
					...prev[notificationIndex],
					...item,
				};

				updateSelectedItem(prev);

				return prev;
			});
		}
	};

	const userRecipientUpdateSelectedItem = (values) => {
		updateRecipient((recipient) =>
			replaceRecipient(recipient, toUserReference(values))
		);
	};

	if (selectedItem.type === 'task') {
		if (
			!executionTypeOptions
				.map((option) => option.value)
				.includes('onAssignment')
		) {
			executionTypeOptions.unshift({
				label: Liferay.Language.get('on-assignment'),
				value: 'onAssignment',
			});
		}
	}
	else if (selectedItem.type !== 'task') {
		executionTypeOptions = executionTypeOptions.filter(({value}) => {
			return value !== 'onAssignment';
		});
	}

	const mountedRef = useRef(false);

	useEffect(() => {

		// Opening the sidebar must not rewrite recipients the definition
		// already has (a missing or empty <recipients/> stays as it is).

		const firstRun = !mountedRef.current;

		mountedRef.current = true;

		if (
			firstRun &&
			selectedItem.data.notifications?.recipients?.[
				notificationIndex
			]?.[0]
		) {
			return;
		}

		if (selectedItem.data.notifications) {
			updateRecipient((recipient) => {
				if (recipientType === 'assetCreator') {
					return replaceRecipient(recipient, {
						assignmentType: ['user'],
					});
				}
				else if (recipientType === 'taskAssignees') {
					return replaceRecipient(recipient, {
						assignmentType: ['taskAssignees'],
					});
				}

				return recipient || {};
			});
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [recipientType]);

	useEffect(() => {
		if (!selectedItem) {
			return;
		}
		let sectionsData = [];

		const recipients =
			selectedItem?.data?.notifications &&
			(selectedItem?.data?.notifications?.recipients?.[
				notificationIndex
			]?.[0] ||
				selectedItem?.data?.notifications?.recipients?.[
					notificationIndex
				]);

		if (recipients && recipientType === 'roleType') {
			for (let i = 0; i < recipients?.roleType?.length; i++) {
				sectionsData.push({
					autoCreate: recipients?.autoCreate?.[i],
					identifier: `${Date.now()}-${i}`,
					roleName: recipients?.roleName?.[i],
					roleType: recipients?.roleType?.[i],
				});
			}
		}
		else if (recipients?.sectionsData && recipientType === 'user') {
			sectionsData = recipients?.sectionsData;
		}

		if (sectionsData.length) {
			setInternalSections(sectionsData);
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<SidebarPanel panelTitle={Liferay.Language.get('information')}>
			<BaseNotificationsInfo
				defaultScript={
					selectedItem.data.notifications?.recipients?.[
						notificationIndex
					]?.[0]?.script?.[0]
				}
				defaultScriptLanguage={
					selectedItem.data.notifications?.recipients?.[
						notificationIndex
					]?.[0]?.scriptLanguage
				}
				deleteSection={deleteSection}
				executionType={executionType}
				executionTypeOptions={executionTypeOptions}
				onScriptLanguageChange={(scriptLanguage) =>
					updateRecipient((recipient) => ({
						...recipient,
						scriptLanguage: [scriptLanguage],
					}))
				}
				hasUnlistedNotificationTypes={hasUnlistedNotificationTypes(
					notificationTypes
				)}
				identifier={identifier}
				internalSections={internalSections}
				items={items}
				notificationDescription={notificationDescription}
				notificationIndex={notificationIndex}
				notificationName={notificationName}
				notificationTypeEmail={notificationTypeEmail}
				notificationTypeUserNotification={
					notificationTypeUserNotification
				}
				recipient={
					selectedItem.data.notifications?.recipients?.[
						notificationIndex
					]?.[0]
				}
				recipientType={recipientType}
				restoreRecipient={(recipient) =>
					updateRecipient(() => recipient)
				}
				roleRecipientUpdateSelectedItem={
					roleRecipientUpdateSelectedItem
				}
				roleTypeRecipientUpdateSelectedItem={
					roleTypeRecipientUpdateSelectedItem
				}
				scriptedRecipientUpdateSelectedItem={
					scriptedRecipientUpdateSelectedItem
				}
				sectionsData={
					selectedItem.data.notifications?.recipients?.[
						notificationIndex
					]?.sectionsData ||
					selectedItem.data.notifications?.recipients?.[
						notificationIndex
					]?.[0]?.sectionsData
				}
				sectionsLength={sectionsLength}
				selectedItem={selectedItem}
				setExecutionType={setExecutionType}
				setInternalSections={setInternalSections}
				setItems={setItems}
				setNotificationDescription={setNotificationDescription}
				setNotificationName={setNotificationName}
				setNotificationTypeEmail={setNotificationTypeEmail}
				setNotificationTypeUserNotification={
					setNotificationTypeUserNotification
				}
				setRecipientType={setRecipientType}
				setSections={setSections}
				setTemplate={setTemplate}
				setTemplateLanguage={setTemplateLanguage}
				showAddButton
				stored={{
					description:
						selectedItem.data.notifications?.description?.[
							notificationIndex
						],
					name:
						selectedItem.data.notifications?.name?.[
							notificationIndex
						],
					notificationTypes,
					template:
						selectedItem.data.notifications?.template?.[
							notificationIndex
						],
				}}
				template={template}
				templateLanguage={templateLanguage}
				updateNotificationType={updateNotificationType}
				userRecipientUpdateSelectedItem={
					userRecipientUpdateSelectedItem
				}
				{...restProps}
			/>
		</SidebarPanel>
	);
};

NotificationsInfo.propTypes = {
	setContentName: PropTypes.func.isRequired,
};

export default NotificationsInfo;
