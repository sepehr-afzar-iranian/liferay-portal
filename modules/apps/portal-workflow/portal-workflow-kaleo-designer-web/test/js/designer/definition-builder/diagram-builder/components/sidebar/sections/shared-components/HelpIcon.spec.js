/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, render} from '@testing-library/react';
import React from 'react';

import HelpIcon from '../../../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/shared-components/HelpIcon';

describe('The HelpIcon component should', () => {
	afterEach(cleanup);

	it('Be reachable with the keyboard', () => {
		const {container} = render(<HelpIcon message="label-name" />);

		const helpIcon = container.querySelector(
			'[role="img"][aria-label="label-name"]'
		);

		expect(helpIcon).toHaveAttribute('tabindex', '0');

		helpIcon.focus();

		expect(helpIcon).toHaveFocus();
	});

	it('Expose its message to assistive technology and to the portal tooltip', () => {
		const {container} = render(
			<HelpIcon className="ml-2" message="label-name" />
		);

		const helpIcon = container.querySelector(
			'[role="img"][aria-label="label-name"]'
		);

		expect(helpIcon).toHaveAttribute('title', 'label-name');
		expect(helpIcon).toHaveClass('lfr-portal-tooltip', 'ml-2');
	});
});
