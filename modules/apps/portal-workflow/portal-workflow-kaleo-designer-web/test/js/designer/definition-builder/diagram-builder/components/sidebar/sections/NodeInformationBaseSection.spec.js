/**
 * SPDX-FileCopyrightText: (c) 2024 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, render} from '@testing-library/react';
import React from 'react';

import {NodeInformationBaseSection} from '../../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/NodeInformationBaseSection';

const mockElements = [];
const mockErrors = {};
const mockSelectedItem = {
	data: {
		description: '',
		label: {},
	},
	id: 'existing-node-id',
};
const mockSetErrors = jest.fn();
const mockSetSelectedItem = jest.fn();
const mockSetSelectedItemNewId = jest.fn();

describe('NodeInformationBaseSection component', () => {
	afterEach(cleanup);

	it('renders correctly with label, name and description inputs with the correct ID', () => {
		render(
			<NodeInformationBaseSection
				elements={mockElements}
				errors={mockErrors}
				selectedItem={mockSelectedItem}
				selectedItemNewId=""
				selectedLanguageId=""
				setErrors={mockSetErrors}
				setSelectedItem={mockSetSelectedItem}
				setSelectedItemNewId={mockSetSelectedItemNewId}
			/>
		);

		expect(
			document.getElementById('workflowDefinitionBaseNodeName')
		).toBeInTheDocument();
		expect(
			document.getElementById('workflowDefinitionBaseNodeLabel')
		).toBeInTheDocument();
		expect(
			document.getElementById('workflowDefinitionBaseNodeDescription')
		).toBeInTheDocument();
	});

	it('renders focusable help icons for the label and node name fields', () => {
		const {container} = render(
			<NodeInformationBaseSection
				elements={mockElements}
				errors={mockErrors}
				selectedItem={mockSelectedItem}
				selectedItemNewId=""
				selectedLanguageId=""
				setErrors={mockSetErrors}
				setSelectedItem={mockSetSelectedItem}
				setSelectedItemNewId={mockSetSelectedItemNewId}
			/>
		);

		const getIcon = (name) =>
			container.querySelector(`[role="img"][aria-label="${name}"]`);

		expect(getIcon('label-name')).toHaveAttribute('tabindex', '0');
		expect(getIcon('name-is-the-node-identifier')).toHaveAttribute(
			'tabindex',
			'0'
		);
	});
});
