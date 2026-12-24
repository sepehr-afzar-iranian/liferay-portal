/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {useState} from 'react';

import {DiagramBuilderContextProvider} from '../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/DiagramBuilderContext';

export default function MockDiagramBuilderContext({
	children,
	mockSelectedNode = null,
}) {
	const [collidingElements, setCollidingElements] = useState(null);
	const [elementRectangle, setElementRectangle] = useState(null);
	const [selectedItem, setSelectedItem] = useState(mockSelectedNode);
	const [selectedItemNewId, setSelectedItemNewId] = useState(null);
	const [selectedTransitionNewName, setSelectedTransitionNewName] = useState(
		null
	);

	const contextProps = {
		collidingElements,
		elementRectangle,
		selectedItem,
		selectedItemNewId,
		selectedTransitionNewName,
		setCollidingElements,
		setElementRectangle,
		setSelectedItem,
		setSelectedItemNewId,
		setSelectedTransitionNewName,
	};

	return (
		<DiagramBuilderContextProvider {...contextProps}>
			{children}
		</DiagramBuilderContextProvider>
	);
}
