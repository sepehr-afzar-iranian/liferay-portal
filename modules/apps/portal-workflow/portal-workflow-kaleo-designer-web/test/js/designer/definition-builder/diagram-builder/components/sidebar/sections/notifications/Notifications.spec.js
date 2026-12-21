/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, render, wait} from '@testing-library/react';
import React, {useContext} from 'react';

import {DiagramBuilderContext} from '../../../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/DiagramBuilderContext';
import Notifications from '../../../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/notifications/Notifications';
import MockDefinitionBuilderContext from '../../../../../../../../mock/MockDefinitionBuilderContext';
import MockDiagramBuilderContext from '../../../../../../../../mock/MockDiagramBuilderContext';

function getTask(recipients) {
	return {
		data: {
			label: {},
			notifications: {
				description: [''],
				executionType: ['onEntry'],
				name: ['notification'],
				notificationTypes: [[{notificationType: 'email'}]],
				recipients: [recipients],
				template: ['template'],
				templateLanguage: ['freemarker'],
			},
		},
		id: 'task',
		type: 'task',
	};
}

function renderNotifications(recipients) {
	let currentItem;

	const Probe = () => {
		({selectedItem: currentItem} = useContext(DiagramBuilderContext));

		return null;
	};

	const result = render(
		<MockDefinitionBuilderContext>
			<MockDiagramBuilderContext mockSelectedNode={getTask(recipients)}>
				<Probe />

				<Notifications
					setContentName={jest.fn()}
					setErrors={jest.fn()}
				/>
			</MockDiagramBuilderContext>
		</MockDefinitionBuilderContext>
	);

	return {
		...result,
		getRecipients: () => currentItem.data.notifications.recipients,
	};
}

describe('Opening the notifications of a task should', () => {
	afterEach(cleanup);

	it('Keep a notification without <recipients> as it is', async () => {
		const {container, getRecipients} = renderNotifications([{}]);

		await wait(() =>
			expect(
				container.querySelector('#notificationName, input')
			).not.toBe(null)
		);

		expect(getRecipients()).toEqual([[{}]]);
	});

	it('Keep an empty <recipients/> as the "none" assignment type', async () => {
		const {container, getRecipients} = renderNotifications([
			{assignmentType: ['none']},
		]);

		await wait(() =>
			expect(container.querySelector('input')).not.toBe(null)
		);

		expect(getRecipients()).toEqual([[{assignmentType: ['none']}]]);
	});
});
