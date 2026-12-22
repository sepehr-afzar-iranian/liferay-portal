/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayForm, {ClayInput, ClaySelect} from '@clayui/form';
import PropTypes from 'prop-types';
import React, {useState} from 'react';

import {DEFAULT_LANGUAGE} from '../../../source-builder/constants';

// Exactly the script-language values of the 7_3_0 workflow XSD.

export const scriptLanguageOptions = [
	{label: 'BeanShell', value: 'beanshell'},
	{label: 'Drools', value: 'drl'},
	{label: 'Groovy', value: 'groovy'},
	{label: 'Java', value: 'java'},
	{label: 'JavaScript', value: 'javascript'},
	{label: 'Python', value: 'python'},
	{label: 'Ruby', value: 'ruby'},
];

const ScriptInput = ({
	defaultScriptLanguage,
	inputValue,
	onScriptLanguageChange,
	updateSelectedItem,
}) => {
	const [script, setScript] = useState(inputValue);
	const [scriptLanguage, setScriptLanguage] = useState(
		defaultScriptLanguage || DEFAULT_LANGUAGE
	);

	return (
		<>
			<label htmlFor="script-language">
				{Liferay.Language.get('script-language')}
			</label>

			<ClaySelect
				aria-label="Select"
				defaultValue={scriptLanguage}
				id="script-language"
				onChange={({target}) => {
					setScriptLanguage(target.value);
					onScriptLanguageChange(target.value);
				}}
			>
				{scriptLanguageOptions.map((item) => (
					<ClaySelect.Option
						key={item.value}
						label={item.label}
						value={item.value}
					/>
				))}
			</ClaySelect>

			<ClayForm.Group>
				<label htmlFor="nodeScript">
					{Liferay.Language.get('script')}
				</label>

				<ClayInput
					component="textarea"
					id="nodeScript"
					onChange={(event) => {
						updateSelectedItem(event, scriptLanguage);
						setScript(event.target.value);
					}}
					placeholder='returnValue = "Transition Name";'
					type="text"
					value={script}
				/>
			</ClayForm.Group>
		</>
	);
};

export default ScriptInput;

ScriptInput.propTypes = {
	inputValue: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
	onScriptLanguageChange: PropTypes.func,
	updateSelectedItem: PropTypes.func,
};
