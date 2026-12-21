/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render, wait} from '@testing-library/react';
import React, {useContext} from 'react';

import {DiagramBuilderContext} from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/DiagramBuilderContext';
import Assignments from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/assignments/Assignments';
import populateAssignmentsData from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/util/populateAssignmentsData';
import {xmlNamespace} from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/constants';
import DeserializeUtil from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {serializeDefinition} from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import MockDefinitionBuilderContext from '../../../../../mock/MockDefinitionBuilderContext';
import MockDiagramBuilderContext from '../../../../../mock/MockDiagramBuilderContext';
import {mockUserAccountsFetch} from '../../../../../utils/userAccounts';
import {
	getReviewTaskDefinitionWithReference,
	getUsersXML,
} from '../../../../../utils/workflowDefinition';

describe('Editing a user assignment after one lookup failed', () => {
	const originalFetch = global.fetch;

	beforeEach(() => {
		// BaseUser searches users with useResource, which uses global fetch.

		global.fetch = jest.fn(() =>
			Promise.resolve({
				json: async () => ({items: []}),
				ok: true,
				status: 200,
			})
		);
	});

	afterEach(() => {
		global.fetch = originalFetch;
		cleanup();
		jest.restoreAllMocks();
	});

	it('Keeps the user that could not be resolved when the other one is removed', async () => {
		mockUserAccountsFetch();

		// User 1 exists, user 99 does not.

		const deserializeUtil = new DeserializeUtil(
			getReviewTaskDefinitionWithReference(
				getUsersXML([{id: 1}, {id: 99}])
			)
		);
		const elements = deserializeUtil.getElements();
		const setElements = jest.fn();

		populateAssignmentsData(elements, setElements);

		await wait(() => expect(setElements).toHaveBeenCalledTimes(1));

		const task = elements.find(({id}) => id === 'Review');

		let current;

		const Probe = () => {
			({selectedItem: current} = useContext(DiagramBuilderContext));

			return null;
		};

		const {container} = render(
			<MockDefinitionBuilderContext>
				<MockDiagramBuilderContext mockSelectedNode={task}>
					<Probe />

					<Assignments errors={{}} setErrors={jest.fn()} />
				</MockDiagramBuilderContext>
			</MockDefinitionBuilderContext>
		);

		const deleteButtons = container.querySelectorAll('.delete-button');

		expect(deleteButtons).toHaveLength(2);

		fireEvent.click(deleteButtons[0]);

		await wait(() =>
			expect(current.data.assignments.userId).toEqual(['99'])
		);

		const serialized = serializeDefinition(
			xmlNamespace,
			deserializeUtil.getMetadata(),
			elements
				.filter(({type}) => type !== 'transition')
				.map((element) =>
					element.id === 'Review' ? current : element
				),
			elements.filter(({type}) => type === 'transition')
		);

		// The fixture reuses the users in notifications and timers too.

		const assignments = serialized.match(
			/<assignments>[\s\S]*?<\/assignments>/
		)[0];

		expect(assignments).toContain('<user-id>99</user-id>');
		expect(assignments).not.toContain('<user-id>1</user-id>');
	});
});
