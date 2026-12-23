/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import PropTypes from 'prop-types';
import React, {useContext, useState} from 'react';

import {DiagramBuilderContext} from '../../../../DiagramBuilderContext';
import {scriptLanguageOptions} from '../../../shared-components/ScriptInput';
import SidebarPanel from '../../SidebarPanel';
import BaseActionsInfo from '../shared-components/BaseActionsInfo';

const ActionsInfo = ({
	identifier,
	index,
	executionTypeInput = () => {
		'';
	},
	sectionsLength,
	setErrors,
	setSections,
}) => {
	const {selectedItem, setSelectedItem} = useContext(DiagramBuilderContext);
	const {actions} = selectedItem.data;

	const stored = actions?.name?.[index] !== undefined && {
		description: actions.description?.[index],
		name: actions.name[index],
		priority: actions.priority?.[index],
		script: actions.script?.[index],
	};

	const [script, setScript] = useState(actions?.script?.[index] || '');

	const [description, setDescription] = useState(
		actions?.description?.[index] || ''
	);

	const [executionTypeOptions, setExecutionTypeOptions] = useState([
		{
			label: Liferay.Language.get('on-entry'),
			value: 'onEntry',
		},
		{
			label: Liferay.Language.get('on-exit'),
			value: 'onExit',
		},
	]);

	const actionTypeOptions = scriptLanguageOptions.map((item) => ({
		...item,
		type: 'script',
	}));

	const [scriptLanguage, setScriptLanguage] = useState(
		actions?.scriptLanguage?.[index] || 'select-a-script-type'
	);

	const defaultActionType = actionTypeOptions.find(
		(item) => item.value === scriptLanguage
	);

	const [selectedActionType, setSelectedActionType] = useState(
		defaultActionType
	);

	if (
		selectedItem.type === 'task' &&
		executionTypeOptions &&
		executionTypeOptions[0].value !== 'onAssignment'
	) {
		executionTypeOptions.unshift({
			label: Liferay.Language.get('on-assignment'),
			value: 'onAssignment',
		});
	}

	const [executionType, setExecutionType] = useState(
		actions?.executionType?.[index] ?? executionTypeOptions[0].value
	);
	const [name, setName] = useState(actions?.name?.[index] || '');
	const [priority, setPriority] = useState(
		stored ? stored.priority ?? '' : 1
	);

	const deleteSection = () => {
		setSections((prevSections) => {
			const newSections = prevSections.filter(
				(prevSection) => prevSection.identifier !== identifier
			);

			updateSelectedItem(newSections);

			return newSections;
		});
	};

	const updateActionInfo = (item) => {
		if (item.name.trim() && item.script.trim() && item.executionType) {
			setSections((prev) => {
				const updatedSection = [...prev];

				updatedSection[index] = {
					...updatedSection[index],
					...item,
				};

				updateSelectedItem(updatedSection);

				return updatedSection;
			});
		}
	};

	const updateSelectedItem = (values) => {
		setSelectedItem((previousItem) => ({
			...previousItem,
			data: {
				...previousItem.data,

				// Unfinished sections have no name yet; the serializer skips them.

				actions: values.some(({name}) => name !== undefined) && {
					description: values.map(({description}) => description),
					executionType: values.map(
						({executionType}) => executionType
					),
					name: values.map(({name}) => name),
					priority: values.map(({priority}) => priority),
					script: values.map(({script}) => script),
					scriptLanguage: values.map(
						({scriptLanguage}) => scriptLanguage
					),
				},
			},
		}));
	};

	return (
		<SidebarPanel panelTitle={Liferay.Language.get('information')}>
			<BaseActionsInfo
				actionTypes={actionTypeOptions}
				description={description}
				executionType={executionType}
				executionTypeInput={executionTypeInput}
				executionTypeOptions={executionTypeOptions}
				index={index}
				name={name}
				placeholderName={Liferay.Language.get('my-action')}
				placeholderScript="${userName} sent you a ${entryType} for review in the workflow."
				priority={priority}
				script={script}
				scriptLanguage={scriptLanguage}
				selectedActionType={selectedActionType}
				selectedItem={selectedItem}
				setDescription={setDescription}
				setErrors={setErrors}
				setExecutionType={setExecutionType}
				setExecutionTypeOptions={setExecutionTypeOptions}
				setName={setName}
				setPriority={setPriority}
				setScript={setScript}
				setScriptLanguage={setScriptLanguage}
				setSelectedActionType={setSelectedActionType}
				stored={stored || undefined}
				updateActionInfo={updateActionInfo}
			/>

			<div className="section-buttons-area">
				<ClayButton
					className="mr-3"
					disabled={actions?.name === ''}
					displayType="secondary"
					onClick={() =>
						setSections((prev) => {
							return [
								...prev,
								{identifier: `${Date.now()}-${prev.length}`},
							];
						})
					}
				>
					{Liferay.Language.get('new-action')}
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
		</SidebarPanel>
	);
};

ActionsInfo.propTypes = {
	executionTypeInput: PropTypes.func,
	identifier: PropTypes.string.isRequired,
	index: PropTypes.number.isRequired,
	sectionsLength: PropTypes.number.isRequired,
	setErrors: PropTypes.func.isRequired,
	setSections: PropTypes.func.isRequired,
};

export default ActionsInfo;
