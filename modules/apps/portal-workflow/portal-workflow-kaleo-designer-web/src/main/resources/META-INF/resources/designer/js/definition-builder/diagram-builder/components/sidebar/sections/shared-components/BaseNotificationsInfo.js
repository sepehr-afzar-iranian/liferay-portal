/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import ClayForm, {ClayInput, ClaySelect} from '@clayui/form';
import ClayMultiSelect from '@clayui/multi-select';
import PropTypes from 'prop-types';
import React, {useEffect, useRef, useState} from 'react';

import {hasUser} from '../../../../util/lookup';
import ScriptInput from '../../../shared-components/ScriptInput';
import SidebarPanel from '../../SidebarPanel';
import Role from '../notifications/Role';
import RoleType from '../notifications/RoleType';
import {isRecipientFinished} from '../notifications/utils';
import BaseUser from './BaseUser';

let recipientTypeOptions = [
	{
		label: Liferay.Language.get('asset-creator'),
		value: 'assetCreator',
	},
	{
		label: Liferay.Language.get('role'),
		value: 'role',
	},
	{
		label: Liferay.Language.get('role-type'),
		value: 'roleType',
	},
	{
		label: Liferay.Language.get('scripted-recipient'),
		value: 'scriptedRecipient',
	},
	{
		label: Liferay.Language.get('user'),
		value: 'user',
	},
];

const BaseNotificationsInfo = ({
	defaultScript,
	defaultScriptLanguage,
	deleteSection,
	executionType,
	executionTypeOptions,
	onScriptLanguageChange,
	hasUnlistedNotificationTypes,
	identifier,
	internalSections,
	items,
	notificationDescription,
	notificationIndex,
	notificationName,
	notificationTypeEmail,
	notificationTypeUserNotification,
	recipient,
	recipientType,
	restoreRecipient,
	roleRecipientUpdateSelectedItem,
	roleTypeRecipientUpdateSelectedItem,
	scriptedRecipientUpdateSelectedItem,
	sectionsData,
	sectionsLength,
	selectedItem,
	setErrors,
	setExecutionType,
	setInternalSections,
	setItems,
	setNotificationDescription,
	setNotificationName,
	setNotificationTypeEmail,
	setNotificationTypeUserNotification,
	setRecipientType,
	setSections,
	setTemplate,
	setTemplateLanguage,
	showAddButton,
	template,
	templateLanguage,
	updateNotificationType,
	userRecipientUpdateSelectedItem,
	...restProps
}) => {
	const [notificationTypesInput, setNotificationTypesInput] = useState('');
	const [recipientChanged, setRecipientChanged] = useState(false);
	const [scriptErased, setScriptErased] = useState(false);

	// Each key press is stored, so an erased script would leave a part of itself.

	const recipientBeforeScript = useRef(recipient);

	const unfinishedRecipient =
		recipientChanged &&
		(scriptErased ||
			!isRecipientFinished(recipientType, recipient, internalSections));

	useEffect(() => {
		if (!unfinishedRecipient) {
			return;
		}

		// Indexes shift and identifiers can repeat, so use a unique mark.

		const mark = {};

		setErrors((previous) => ({
			...previous,
			unfinishedRecipients: [
				...(previous.unfinishedRecipients || []),
				mark,
			],
		}));

		return () =>
			setErrors((previous) => ({
				...previous,
				unfinishedRecipients: (
					previous.unfinishedRecipients || []
				).filter((unfinished) => unfinished !== mark),
			}));
	}, [setErrors, unfinishedRecipient]);

	if (selectedItem.type === 'task') {
		if (
			!recipientTypeOptions
				.map((option) => option.value)
				.includes('taskAssignees')
		) {
			recipientTypeOptions.push({
				label: Liferay.Language.get('task-assignees'),
				value: 'taskAssignees',
			});
		}
	}
	else if (selectedItem.type !== 'task') {
		recipientTypeOptions = recipientTypeOptions.filter(({value}) => {
			return value !== 'taskAssignees';
		});
	}

	const recipientTypeComponents = {
		role: Role,
		roleType: RoleType,
		scriptedRecipient: ScriptInput,
		user: BaseUser,
	};

	const RecipientTypeComponent = recipientTypeComponents[recipientType];

	const templateLanguageOptions = [
		{
			label: Liferay.Language.get('freemarker'),
			value: 'freemarker',
		},
		{
			label: Liferay.Language.get('text'),
			value: 'text',
		},
	];

	const getUpdateSelectedItem = (recipientType) => {
		let updateSelectedItem;

		if (recipientType === 'role') {
			updateSelectedItem = roleRecipientUpdateSelectedItem;
		}
		else if (recipientType === 'roleType') {
			updateSelectedItem = roleTypeRecipientUpdateSelectedItem;
		}
		else if (recipientType === 'scriptedRecipient') {
			updateSelectedItem = scriptedRecipientUpdateSelectedItem;
		}
		else if (recipientType === 'user') {
			updateSelectedItem = userRecipientUpdateSelectedItem;
		}

		return (value, scriptLanguage) => {
			setRecipientChanged(true);

			if (recipientType === 'scriptedRecipient') {
				const script = value.target.value;

				setScriptErased(!script.trim());

				if (script.trim()) {
					updateSelectedItem(script, scriptLanguage);
				}
				else {
					restoreRecipient(recipientBeforeScript.current || {});
				}

				return;
			}

			// Rows that name nobody would be stored as the asset creator or as no
			// role at all, so keep the old recipient until there is a new one.

			if (
				(recipientType === 'user' && !hasUser(value)) ||
				(recipientType === 'roleType' &&
					!value.some(({roleName}) => roleName))
			) {
				return;
			}

			updateSelectedItem(value);
		};
	};

	useEffect(() => {
		const checkedTrue = items[0].children
			.filter((child) => {
				return child.checked === true;
			})
			.map((child) => child.label);

		if (checkedTrue.includes(Liferay.Language.get('email'))) {
			setNotificationTypeEmail(true);
		}
		else {
			setNotificationTypeEmail(false);
		}

		if (checkedTrue.includes(Liferay.Language.get('user-notification'))) {
			setNotificationTypeUserNotification(true);
		}
		else {
			setNotificationTypeUserNotification(false);
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [items]);

	return (
		<>
			<ClayForm.Group>
				<label htmlFor="notificationName">
					{Liferay.Language.get('name')}

					<span className="ml-1 mr-1 text-warning">*</span>
				</label>

				<ClayInput
					autoComplete="off"
					id="notificationName"
					onBlur={() => updateNotificationType()}
					onChange={({target}) => setNotificationName(target.value)}
					placeholder={Liferay.Language.get('notification')}
					type="text"
					value={notificationName}
				/>
			</ClayForm.Group>

			<ClayForm.Group>
				<label htmlFor="notificationDescription">
					{Liferay.Language.get('description')}
				</label>

				<ClayInput
					autoComplete="off"
					id="notificationDescription"
					onBlur={() => updateNotificationType()}
					onChange={({target}) =>
						setNotificationDescription(target.value)
					}
					type="text"
					value={notificationDescription}
				/>
			</ClayForm.Group>

			<ClayForm.Group>
				<label htmlFor="template-language">
					{Liferay.Language.get('template-language')}
				</label>

				<ClaySelect
					aria-label="Select"
					id="template-language"
					onBlur={() => updateNotificationType()}
					onChange={({target}) => setTemplateLanguage(target.value)}
					value={templateLanguage}
				>
					{templateLanguageOptions.map((item) => (
						<ClaySelect.Option
							key={item.value}
							label={item.label}
							value={item.value}
						/>
					))}
				</ClaySelect>
			</ClayForm.Group>

			<ClayForm.Group>
				<label htmlFor="template">
					{Liferay.Language.get('template')}

					<span className="ml-1 mr-1 text-warning">*</span>
				</label>

				<ClayInput
					component="textarea"
					id="template"
					onBlur={() => updateNotificationType()}
					onChange={({target}) => setTemplate(target.value)}
					placeholder="${userName} sent you a ${entryType} for review in the workflow."
					type="text"
					value={template}
				/>
			</ClayForm.Group>

			<ClayForm.Group>
				<label htmlFor="notification-types">
					{Liferay.Language.get('notification-types')}

					<span className="ml-1 mr-1 text-warning">*</span>
				</label>

				<ClayMultiSelect
					id="notification-types"
					inputValue={notificationTypesInput}
					items={items[0].children.filter(({checked}) => checked)}
					onBlur={() => updateNotificationType()}
					onChange={setNotificationTypesInput}
					onItemsChange={(selectedItems) =>
						setItems([
							{
								...items[0],
								children: items[0].children.map((child) => ({
									...child,
									checked: selectedItems.some(
										({value}) => value === child.value
									),
								})),
							},
						])
					}
					sourceItems={items[0].children}
				/>
			</ClayForm.Group>

			{executionTypeOptions && (
				<ClayForm.Group>
					<label htmlFor="execution-type">
						{Liferay.Language.get('execution-type')}
					</label>

					<ClaySelect
						aria-label="Select"
						id="execution-type"
						onBlur={() => updateNotificationType()}
						onChange={({target}) => setExecutionType(target.value)}
						value={executionType}
					>
						{executionTypeOptions.map((item) => (
							<ClaySelect.Option
								key={item.value}
								label={item.label}
								value={item.value}
							/>
						))}
					</ClaySelect>
				</ClayForm.Group>
			)}

			<ClayForm.Group className="recipient-type-form-group">
				<label htmlFor="recipient-type">
					{Liferay.Language.get('recipient-type')}
				</label>

				<ClaySelect
					aria-label="Select"
					disabled={
						notificationName.trim() === '' ||
						template.trim() === '' ||
						(!notificationTypeEmail &&
							!notificationTypeUserNotification &&
							!hasUnlistedNotificationTypes)
					}
					id="recipient-type"
					onChange={({target}) => {
						setRecipientChanged(true);
						setScriptErased(false);

						recipientBeforeScript.current = recipient;

						setRecipientType(target.value);

						setInternalSections([{identifier: `${Date.now()}-0`}]);

						updateNotificationType();
					}}
					value={recipientType}
				>
					{recipientTypeOptions.map((item) => (
						<ClaySelect.Option
							disabled={item.disabled}
							key={item.value}
							label={item.label}
							value={item.value}
						/>
					))}
				</ClaySelect>
			</ClayForm.Group>

			{RecipientTypeComponent &&
				recipientType !== 'assetCreator' &&
				recipientType !== 'taskAssignees' && (
					<SidebarPanel panelTitle={Liferay.Language.get('type')}>
						<ClayForm.Group className="recipient-type-form-group">
							{internalSections.map((props, index) => (
								<RecipientTypeComponent
									defaultScriptLanguage={
										defaultScriptLanguage
									}
									onScriptLanguageChange={(scriptLanguage) => {

										// Without a script, it is stored with the script.

										if (
											!scriptErased &&
											recipient?.script?.[0]?.trim()
										) {
											onScriptLanguageChange(
												scriptLanguage
											);
										}
									}}
									index={index}
									inputValue={defaultScript}
									key={`section-${identifier}`}
									notificationIndex={notificationIndex}
									sectionsData={sectionsData}
									sectionsLength={internalSections.length}
									setErrors={setErrors}
									setSections={setInternalSections}
									updateSelectedItem={getUpdateSelectedItem(
										recipientType
									)}
									{...props}
									{...restProps}
								/>
							))}
						</ClayForm.Group>
					</SidebarPanel>
				)}

			<div className="sheet-subtitle" />
			{showAddButton && (
				<div className="section-buttons-area">
					<ClayButton
						className="mr-3"
						disabled={
							notificationName.trim() === '' ||
							template.trim() === '' ||
							(!notificationTypeEmail &&
								!notificationTypeUserNotification &&
								!hasUnlistedNotificationTypes)
						}
						displayType="secondary"
						onClick={() =>
							setSections((prev) => {
								return [
									...prev,
									{
										identifier: `${Date.now()}-${
											prev.length
										}`,
									},
								];
							})
						}
					>
						{Liferay.Language.get('new-notification')}
					</ClayButton>

					{sectionsLength > 1 && (
						<ClayButtonWithIcon
							className="delete-button"
							displayType="unstyled"
							onClick={deleteSection}
							symbol="trash"
						/>
					)}
				</div>
			)}
		</>
	);
};

BaseNotificationsInfo.propTypes = {
	defaultScript: PropTypes.string,
	defaultScriptLanguage: PropTypes.string,
	deleteSection: PropTypes.func,
	executionType: PropTypes.string,
	executionTypeOptions: PropTypes.array,
	onScriptLanguageChange: PropTypes.func,
	hasUnlistedNotificationTypes: PropTypes.bool,
	identifier: PropTypes.string,
	internalSections: PropTypes.array,
	items: PropTypes.array,
	notificationDescription: PropTypes.string,
	notificationIndex: PropTypes.number,
	notificationName: PropTypes.string,
	notificationTypeEmail: PropTypes.bool,
	notificationTypeUserNotification: PropTypes.bool,
	recipient: PropTypes.object,
	recipientType: PropTypes.string,
	restoreRecipient: PropTypes.func,
	roleRecipientUpdateSelectedItem: PropTypes.func,
	roleTypeRecipientUpdateSelectedItem: PropTypes.func,
	scriptedRecipientUpdateSelectedItem: PropTypes.func,
	sectionsData: PropTypes.array,
	sectionsLength: PropTypes.number,
	selectedItem: PropTypes.object,
	setErrors: PropTypes.func,
	setExecutionType: PropTypes.func,
	setInternalSections: PropTypes.func,
	setItems: PropTypes.func,
	setNotificationDescription: PropTypes.func,
	setNotificationName: PropTypes.func,
	setNotificationTypeEmail: PropTypes.func,
	setNotificationTypeUserNotification: PropTypes.func,
	setRecipientType: PropTypes.func,
	setSections: PropTypes.func,
	setSelectedItem: PropTypes.func,
	setTemplate: PropTypes.func,
	setTemplateLanguage: PropTypes.func,
	showAddButton: PropTypes.bool,
	template: PropTypes.string,
	templateLanguage: PropTypes.string,
	updateNotificationType: PropTypes.func,
	userRecipientUpdateSelectedItem: PropTypes.func,
};
export default BaseNotificationsInfo;
