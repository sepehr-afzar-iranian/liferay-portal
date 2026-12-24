/**
 * SPDX-FileCopyrightText: (c) 2024 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {createContext} from 'react';

// Ported from DefinitionBuilderContext.tsx (no TypeScript on 7.3). The value
// is whatever the provider is given: `elements`, `setElements`,
// `selectedLanguageId`, `setShowDefinitionInfo`, `setDefinitionName`,
// `setDefinitionDescription` and friends. The 7.4 AI/MCP/statuses/
// functionActionExecutors/scope/accountEntryId fields are not carried over.

const DefinitionBuilderContext = createContext({});

const DefinitionBuilderContextProvider = ({children, ...props}) => {
	return (
		<DefinitionBuilderContext.Provider value={props}>
			{children}
		</DefinitionBuilderContext.Provider>
	);
};

export {DefinitionBuilderContext, DefinitionBuilderContextProvider};
