/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {useState} from 'react';
import {ReactFlowProvider} from 'react-flow-renderer';

import {DefinitionBuilderContextProvider} from '../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilderContext';
import {defaultNodes} from '../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/nodes/utils';

export default function MockDefinitionBuilderContext({
	children,
	mockElements = defaultNodes,
	sourceView = false,
}) {
	const [blockingError, setBlockingError] = useState({errorType: ''});
	const [definitionDescription, setDefinitionDescription] = useState('');
	const [definitionName, setDefinitionName] = useState('');
	const [
		definitionTitleTranslations,
		setDefinitionTitleTranslations,
	] = useState({});
	const [elements, setElements] = useState(mockElements);
	const [selectedLanguageId, setSelectedLanguageId] = useState('');
	const [showDefinitionInfo, setShowDefinitionInfo] = useState(false);

	const contextProps = {
		blockingError,
		definitionDescription,
		definitionName,
		definitionTitleTranslations,
		elements,
		selectedLanguageId,
		setBlockingError,
		setDefinitionDescription,
		setDefinitionName,
		setDefinitionTitleTranslations,
		setElements,
		setSelectedLanguageId,
		setShowDefinitionInfo,
		showDefinitionInfo,
		sourceView,
	};

	return (
		<DefinitionBuilderContextProvider {...contextProps}>
			<ReactFlowProvider>{children}</ReactFlowProvider>
		</DefinitionBuilderContextProvider>
	);
}
