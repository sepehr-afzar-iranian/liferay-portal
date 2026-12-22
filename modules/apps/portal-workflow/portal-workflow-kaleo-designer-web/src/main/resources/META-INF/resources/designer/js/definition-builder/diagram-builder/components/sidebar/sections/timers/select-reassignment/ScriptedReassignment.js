/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import ClayLayout from '@clayui/layout';
import React, {useContext, useEffect, useState} from 'react';

import {DEFAULT_LANGUAGE} from '../../../../../../source-builder/constants';
import {DiagramBuilderContext} from '../../../../../DiagramBuilderContext';
import {scriptLanguageOptions} from '../../../../shared-components/ScriptInput';
import SidebarPanel from '../../../SidebarPanel';

const ScriptedReassignment = ({
	actionData,
	actionSectionsIndex,
	setActionSections,
	setContentName,
	timersIndex,
}) => {
	const {selectedItem, setScriptedReassignmentTimerIndex} = useContext(
		DiagramBuilderContext
	);

	const [showScriptData, setShowScriptData] = useState(
		selectedItem?.data.taskTimers?.reassignments?.script
	);

	const addSourceButtonName = Liferay.Language.get('add-source-code');

	const scriptLanguage = [].concat(
		actionData?.scriptLanguage || DEFAULT_LANGUAGE
	)[0];

	const scriptLanguageLabel =
		scriptLanguageOptions.find(({value}) => value === scriptLanguage)
			?.label ?? scriptLanguage;

	const panelTitle = `${Liferay.Language.get(
		'source-code'
	)} (${scriptLanguageLabel})`;

	const goToEditor = (timersIndex) => {
		setContentName('scripted-reassignment');
		setScriptedReassignmentTimerIndex(timersIndex);
	};

	const deleteScript = () => {
		setActionSections((currentSections) =>
			currentSections.map((section, index) =>
				index === actionSectionsIndex
					? {...section, script: undefined}
					: section
			)
		);
	};

	useEffect(() => {
		setShowScriptData(actionData?.script);
	}, [actionData]);

	return (
		<SidebarPanel panelTitle={panelTitle}>
			{showScriptData ? (
				<ClayLayout.ContentCol className="current-node-data-area" float>
					<ClayLayout.Row
						className="current-node-data-row"
						justify="between"
					>
						<ClayButton
							className="link-secondary text-decoration-underline truncate-container"
							displayType="unstyled"
							onClick={() => goToEditor(timersIndex)}
						>
							<span>{Liferay.Language.get('script')}</span>
						</ClayButton>

						<ClayButtonWithIcon
							className="delete-button text-secondary trash-button"
							displayType="unstyled"
							onClick={deleteScript}
							symbol="trash"
						/>
					</ClayLayout.Row>
				</ClayLayout.ContentCol>
			) : (
				<ClayButton
					displayType="secondary"
					onClick={() => goToEditor(timersIndex)}
				>
					{addSourceButtonName.toUpperCase()}
				</ClayButton>
			)}
		</SidebarPanel>
	);
};

export default ScriptedReassignment;
