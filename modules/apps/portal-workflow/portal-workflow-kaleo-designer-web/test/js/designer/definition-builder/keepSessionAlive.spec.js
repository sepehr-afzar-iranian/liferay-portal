/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {cleanup, render} from '@testing-library/react';
import * as frontendJSWebModule from 'frontend-js-web';
import React from 'react';

import DefinitionBuilder from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilder';

const FIVE_MINUTES = 5 * 60 * 1000;

describe('While the designer is open it should', () => {
	const originalGetPathMain = Liferay.ThemeDisplay.getPathMain;
	const originalSession = Liferay.Session;

	let fetchSpy;

	const getPings = () =>
		fetchSpy.mock.calls.filter(([url]) => url === '/c/portal/extend_session');

	beforeEach(() => {
		jest.useFakeTimers();

		Liferay.ThemeDisplay.getPathMain = () => '/c';

		delete Liferay.Session;

		fetchSpy = jest
			.spyOn(frontendJSWebModule, 'fetch')
			.mockImplementation(() => Promise.reject(new Error()));

		fetchSpy.mockClear();
	});

	afterEach(() => {
		cleanup();
		jest.restoreAllMocks();
		jest.useRealTimers();

		Liferay.ThemeDisplay.getPathMain = originalGetPathMain;
		Liferay.Session = originalSession;
	});

	it('extend the session when the portal does not, ignoring failures', () => {
		render(<DefinitionBuilder />);

		expect(getPings()).toHaveLength(0);

		jest.advanceTimersByTime(2 * FIVE_MINUTES);

		expect(getPings()).toHaveLength(2);
	});

	it('leave the session to Liferay.Session, even when it is created late', () => {
		render(<DefinitionBuilder />);

		Liferay.Session = {};

		jest.advanceTimersByTime(2 * FIVE_MINUTES);

		expect(getPings()).toHaveLength(0);
	});

	it('stop extending the session after it is unmounted', () => {
		const {unmount} = render(<DefinitionBuilder />);

		jest.advanceTimersByTime(FIVE_MINUTES);

		unmount();

		jest.advanceTimersByTime(2 * FIVE_MINUTES);

		expect(getPings()).toHaveLength(1);
	});

	it('not extend the session in read-only mode', () => {
		render(<DefinitionBuilder readOnly />);

		jest.advanceTimersByTime(2 * FIVE_MINUTES);

		expect(getPings()).toHaveLength(0);
	});
});
