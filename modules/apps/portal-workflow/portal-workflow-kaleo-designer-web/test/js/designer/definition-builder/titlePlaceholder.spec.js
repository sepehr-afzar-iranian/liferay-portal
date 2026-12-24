/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render} from '@testing-library/react';
import frontendJSWebModule from 'frontend-js-web';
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

describe('posted titles', () => {
	const post = (props) => {
		let form;

		const submit = jest
			.spyOn(HTMLFormElement.prototype, 'submit')
			.mockImplementation(function () {
				form = this;
			});

		const {getByText} = render(
			<DefinitionBuilder
				languageIds={['en_US', 'es_ES', 'fa_IR']}
				portalDefaultLanguageId="fa_IR"
				{...props}
			/>
		);

		fireEvent.click(getByText('publish'));

		submit.mockRestore();

		return Array.from(form.elements)
			.filter(({name}) => name.startsWith('title_'))
			.map(({name, value}) => [name, value]);
	};

	afterEach(cleanup);

	it('include the portal default language, which publishing requires', () => {
		expect(
			post({translations: {en_US: 'My flow', es_ES: 'Mi flujo'}})
		).toEqual([
			['title_en_US', 'My flow'],
			['title_es_ES', 'Mi flujo'],
			['title_fa_IR', 'My flow'],
		]);
		cleanup();

		expect(post({translations: {es_ES: 'Mi flujo'}})).toEqual([
			['title_es_ES', 'Mi flujo'],
			['title_fa_IR', 'Mi flujo'],
		]);
	});

	it('keep the one in the portal default language', () => {
		expect(post({translations: {en_US: 'a', fa_IR: 'b'}})).toEqual([
			['title_en_US', 'a'],
			['title_fa_IR', 'b'],
		]);
	});

	it('stay empty without any title', () => {
		expect(post({translations: {}})).toEqual([]);
	});
});

it('Cancel leaves the designer, also after a save', () => {
	const {navigate} = frontendJSWebModule;

	frontendJSWebModule.navigate = jest.fn();

	const {getByText} = render(<DefinitionBuilder cancelURL="/list" />);

	fireEvent.click(getByText('cancel'));

	expect(frontendJSWebModule.navigate).toHaveBeenCalledWith('/list');

	frontendJSWebModule.navigate = navigate;
});
