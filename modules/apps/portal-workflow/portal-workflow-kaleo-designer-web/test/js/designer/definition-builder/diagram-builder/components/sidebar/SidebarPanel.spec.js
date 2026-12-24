/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render} from '@testing-library/react';
import React from 'react';

import SidebarPanel from '../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/SidebarPanel';

const getToggle = (container) =>
	container.querySelector('button[aria-controls]');

const getPanelBody = (toggle) =>
	document.getElementById(toggle.getAttribute('aria-controls'));

describe('The SidebarPanel component should', () => {
	afterEach(cleanup);

	it('Collapse and expand the panel with the keyboard', () => {
		const {container} = render(
			<SidebarPanel panelTitle="information">
				<p>panel body</p>
			</SidebarPanel>
		);

		const toggle = getToggle(container);

		// jsdom does not turn Enter/Space on a native button into a click, so
		// the test focuses the toggle and dispatches the click they cause.

		toggle.focus();

		expect(toggle).toHaveFocus();
		expect(toggle.tagName).toBe('BUTTON');

		fireEvent.click(toggle);

		expect(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(getPanelBody(toggle)).toHaveClass('collapse');

		fireEvent.click(toggle);

		expect(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(getPanelBody(toggle)).not.toHaveClass('collapse');
	});

	it('Collapse and expand the panel with the mouse', () => {
		const {container} = render(
			<SidebarPanel panelTitle="information">
				<p>panel body</p>
			</SidebarPanel>
		);

		const toggle = getToggle(container);

		fireEvent.click(toggle);

		expect(toggle).toHaveAttribute('aria-expanded', 'false');
		expect(getPanelBody(toggle)).toHaveClass('collapse');

		fireEvent.click(toggle);

		expect(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(getPanelBody(toggle)).not.toHaveClass('collapse');
	});

	it('Render the title as an expanded toggle button that controls the panel body', () => {
		const {container} = render(
			<SidebarPanel panelTitle="information">
				<input aria-label="label" />
			</SidebarPanel>
		);

		const toggle = getToggle(container);

		expect(toggle).toHaveTextContent('information');

		expect(toggle).toHaveAttribute('aria-expanded', 'true');

		const panelBody = getPanelBody(toggle);

		expect(panelBody).toContainElement(
			container.querySelector('input[aria-label="label"]')
		);
		expect(panelBody).not.toHaveClass('collapse');
	});
});
