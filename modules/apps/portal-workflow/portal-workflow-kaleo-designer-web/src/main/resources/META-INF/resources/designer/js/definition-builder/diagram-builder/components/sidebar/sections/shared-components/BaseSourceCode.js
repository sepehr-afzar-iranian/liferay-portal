/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React from 'react';

import CodeMirrorEditor from '../../../../../shared/components/CodeMirrorEditor';

const BaseSourceCode = ({
	scriptLanguage,
	scriptSourceCode,
	updateSelectedItem,
}) => {
	return (
		<CodeMirrorEditor
			mode={
				[].concat(scriptLanguage)[0] === 'javascript'
					? 'javascript'
					: 'groovy'
			}
			onChange={(value) => {
				updateSelectedItem(value);
			}}
			readOnly={false}
			value={scriptSourceCode ? scriptSourceCode[0] : ''}
		/>
	);
};

export default BaseSourceCode;
