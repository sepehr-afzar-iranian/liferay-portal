/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {act, cleanup, render, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, {useContext, useEffect} from 'react';

import {DefinitionBuilderContext} from '../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilderContext';
import UpperToolbar from '../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/shared/components/toolbar/UpperToolbar';
import MockDefinitionBuilderContext from '../../../../../../mock/MockDefinitionBuilderContext';

// @testing-library/react 8 has no `screen`.

const screen = within(document.body);

const props = {
	displayNames: ['English (United States)'],
	languageIds: ['en_US'],
	title: 'New Workflow',
	translations: {},
	version: '0',
};

describe('The UpperToolbar component should', () => {
	let container;

	beforeAll(() => {
		const renderResult = render(
			<MockDefinitionBuilderContext>
				<UpperToolbar {...props} />
			</MockDefinitionBuilderContext>
		);

		container = renderResult.container;
	});

	it('Be rendered with all buttons and title input', () => {
		const tbarItems = container.querySelectorAll('li.tbar-item');

		// 7.3 port: no definition-info button (the revision panel is
		// dropped; 7.3 has its own revision history page).

		expect(tbarItems.length).toBe(6);
		expect(tbarItems[0]).toHaveTextContent(
			Liferay.ThemeDisplay.getLanguageId()
		);
		const inputTitle = tbarItems[1].querySelector('input#definition-title');

		expect(inputTitle).toBeTruthy();

		expect(tbarItems[2]).toHaveTextContent('cancel');
		expect(tbarItems[3]).toHaveTextContent('save');
		expect(tbarItems[4]).toHaveTextContent('publish');
		const sourceButton = tbarItems[5].querySelector(
			'svg.lexicon-icon-code'
		);

		expect(sourceButton).toBeTruthy();
	});

	afterEach(cleanup);

	it('Disable Save and Publish and show the error while a blocking error is set', () => {
		let definitionBuilderContext;

		const ContextSpy = () => {
			const context = useContext(DefinitionBuilderContext);

			useEffect(() => {
				definitionBuilderContext = context;
			});

			return null;
		};

		const onSubmit = jest.fn();

		render(
			<MockDefinitionBuilderContext>
				<UpperToolbar {...props} onSubmit={onSubmit} />

				<ContextSpy />
			</MockDefinitionBuilderContext>
		);

		const save = () => screen.getByText('save').closest('button');
		const publish = () => screen.getByText('publish').closest('button');

		expect(save()).toBeEnabled();
		expect(publish()).toBeEnabled();
		expect(screen.queryByRole('alert')).toBeNull();

		act(() => {
			definitionBuilderContext.setBlockingError({
				errorMessage: 'please-rename-this-with-another-words',
				errorType: 'duplicated',
			});
		});

		expect(save()).toBeDisabled();
		expect(publish()).toBeDisabled();
		expect(screen.getByRole('alert')).toHaveTextContent(
			'please-rename-this-with-another-words'
		);

		userEvent.click(save());
		userEvent.click(publish());

		expect(onSubmit).not.toHaveBeenCalled();

		act(() => {
			definitionBuilderContext.setBlockingError({errorType: ''});
		});

		expect(save()).toBeEnabled();
		expect(screen.queryByRole('alert')).toBeNull();

		userEvent.click(save());

		expect(onSubmit).toHaveBeenCalledWith('save');
	});

	it('Ignore a blocking error in the source view, where the source text is posted', () => {
		let definitionBuilderContext;

		const ContextSpy = () => {
			const context = useContext(DefinitionBuilderContext);

			useEffect(() => {
				definitionBuilderContext = context;
			});

			return null;
		};

		const onSubmit = jest.fn();

		render(
			<MockDefinitionBuilderContext sourceView>
				<UpperToolbar {...props} onSubmit={onSubmit} />

				<ContextSpy />
			</MockDefinitionBuilderContext>
		);

		act(() => {
			definitionBuilderContext.setBlockingError({
				errorMessage: 'please-rename-this-with-another-words',
				errorType: 'duplicated',
			});
		});

		expect(screen.getByText('save').closest('button')).toBeEnabled();
		expect(screen.queryByRole('alert')).toBeNull();

		userEvent.click(screen.getByText('publish'));

		expect(onSubmit).toHaveBeenCalledWith('publish');
	});
});
