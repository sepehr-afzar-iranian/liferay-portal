/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {useContext} from 'react';

import {DiagramBuilderContext} from '../../../../DiagramBuilderContext';
import BaseSourceCode from '../shared-components/BaseSourceCode';

const TimerSourceCode = () => {
	const {scriptedReassignment, setScriptedReassignment} = useContext(
		DiagramBuilderContext
	);

	const {script, scriptLanguage, updateScript} = scriptedReassignment;

	return (
		<BaseSourceCode
			scriptLanguage={scriptLanguage}
			scriptSourceCode={script}
			updateSelectedItem={(value) => {
				const newScript = value.trim() ? [value] : undefined;

				setScriptedReassignment((previous) => ({
					...previous,
					script: newScript,
				}));

				updateScript(newScript);
			}}
		/>
	);
};

export default TimerSourceCode;
