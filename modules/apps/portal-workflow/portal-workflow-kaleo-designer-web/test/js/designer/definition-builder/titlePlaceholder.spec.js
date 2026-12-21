/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, render} from '@testing-library/react';
import React from 'react';

import DefinitionBuilder from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilder';

describe('title placeholder', () => {
	afterEach(cleanup);

	it('shows a title from another language as the placeholder only', () => {
		render(
			<DefinitionBuilder
				displayNames={['English', 'Spanish']}
				languageIds={['en_US', 'es_ES']}
				translations={{es_ES: 'Aprobador'}}
			/>
		);

		const input = document.getElementById('definition-title');

		expect(input.value).toBe('');
		expect(input.placeholder).toBe('Aprobador');
	});

	it('prefers the title default language over other translations', () => {
		render(
			<DefinitionBuilder
				defaultLanguageId="en_US"
				displayNames={['Swedish', 'English', 'Spanish']}
				languageIds={['sv_SE', 'en_US', 'es_ES']}
				translations={{
					sv_SE: 'Enskild godkännare',
					en_US: 'Single Approver',
				}}
			/>
		);

		// Swedish comes first, so "any translation" alone would pick it.

		expect(document.getElementById('definition-title').placeholder).toBe(
			'Single Approver'
		);
	});
});
