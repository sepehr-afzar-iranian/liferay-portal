/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {cleanup, render} from '@testing-library/react';
import * as frontendJSWebModule from 'frontend-js-web';
import React from 'react';

import DefinitionBuilder from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilder';

const SESSION_TIMEOUT = 60;

const HALF_TIMEOUT = (SESSION_TIMEOUT * 1000) / 2;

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
		render(<DefinitionBuilder sessionTimeout={SESSION_TIMEOUT} />);

		expect(getPings()).toHaveLength(0);

		jest.advanceTimersByTime(2 * HALF_TIMEOUT);

		expect(getPings()).toHaveLength(2);
	});

	it('leave the session to Liferay.Session, even when it is created late', () => {
		render(<DefinitionBuilder sessionTimeout={SESSION_TIMEOUT} />);

		Liferay.Session = {};

		jest.advanceTimersByTime(2 * HALF_TIMEOUT);

		expect(getPings()).toHaveLength(0);
	});

	it('stop extending the session after it is unmounted', () => {
		const {unmount} = render(<DefinitionBuilder sessionTimeout={SESSION_TIMEOUT} />);

		jest.advanceTimersByTime(HALF_TIMEOUT);

		unmount();

		jest.advanceTimersByTime(2 * HALF_TIMEOUT);

		expect(getPings()).toHaveLength(1);
	});

	it('not extend the session in read-only mode', () => {
		render(<DefinitionBuilder readOnly sessionTimeout={SESSION_TIMEOUT} />);

		jest.advanceTimersByTime(2 * HALF_TIMEOUT);

		expect(getPings()).toHaveLength(0);
	});

	it('not extend a session that never ends', () => {
		render(<DefinitionBuilder sessionTimeout={-1} />);

		jest.advanceTimersByTime(HALF_TIMEOUT);

		expect(getPings()).toHaveLength(0);
	});
});
