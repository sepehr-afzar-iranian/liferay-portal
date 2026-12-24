/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {cleanup, render} from '@testing-library/react';
import React from 'react';

import TranslationSelector from '../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/shared/components/TranslationSelector';

describe('The TranslationSelector component should', () => {
	afterEach(cleanup);

	it('make room for the flags at the start of the items, also in RTL', () => {
		render(
			<TranslationSelector
				displayNames={['Arabic', 'English']}
				languageIds={['ar_SA', 'en_US']}
				onSelectedLanguageIdChange={() => {}}
				selectedLanguageId="ar_SA"
			/>
		);

		expect(
			document.querySelector('.dropdown-menu-indicator-start')
		).toBeTruthy();
	});
});
