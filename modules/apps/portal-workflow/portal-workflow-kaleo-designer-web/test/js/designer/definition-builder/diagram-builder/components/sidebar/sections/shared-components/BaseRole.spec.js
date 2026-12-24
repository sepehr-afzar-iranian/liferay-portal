/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render, wait} from '@testing-library/react';
import * as frontendJSWebModule from 'frontend-js-web';
import fs from 'fs';
import path from 'path';
import React from 'react';

import BaseRole from '../../../../../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/shared-components/BaseRole';

describe('The BaseRole component should', () => {
	const frontendJSWebFetchSpier = jest.spyOn(frontendJSWebModule, 'fetch');
	const defaultProps = {
		defaultFieldValue: {
			id: 'id',
			name: 'name',
		},
		inputLabel: 'input',
		selectLabel: 'select',
		updateSelectedItem: jest.fn(),
	};

	afterEach(cleanup);

	afterAll(() => {
		frontendJSWebFetchSpier.mockRestore();
	});

	beforeEach(() => {
		frontendJSWebFetchSpier.mockClear();
	});

	it('Call /o/headless-admin-user/v1.0/roles endpoint with the desired arguments', async () => {
		frontendJSWebFetchSpier.mockResolvedValue({
			json: async () => ({items: []}),
		});

		render(<BaseRole {...defaultProps} />);

		await wait(() => {
			expect(frontendJSWebFetchSpier).toHaveBeenCalledTimes(1);
		});

		expect(frontendJSWebFetchSpier).toHaveBeenCalledWith(

			// The Jest Liferay mock prefixes origin and a '/' path context.

			expect.stringMatching(
				/\/o\/headless-admin-user\/v1\.0\/roles\?pageSize=-1$/
			),
			expect.any(Object)
		);
	});

	it('Render the role ID field as read only', async () => {
		frontendJSWebFetchSpier.mockResolvedValue({
			json: async () => ({items: []}),
		});

		const {getByLabelText} = render(<BaseRole {...defaultProps} />);

		await wait(() => {
			expect(frontendJSWebFetchSpier).toHaveBeenCalled();
		});

		expect(getByLabelText(/^input/)).toBeDisabled();
	});

	it('Filter roles by the typed text, also when it is not a valid regular expression', async () => {
		frontendJSWebFetchSpier.mockResolvedValue({
			json: async () => ({
				items: [
					{id: 1, name: 'Reviewer (Site)'},
					{id: 2, name: 'Guest'},
				],
			}),
		});

		const {findByText, getByLabelText, getByText, queryByText} = render(
			<BaseRole {...defaultProps} />
		);

		fireEvent.focus(getByLabelText('select'));

		await findByText('Guest');

		fireEvent.change(getByLabelText('select'), {target: {value: '('}});

		expect(queryByText('Guest')).toBeNull();
		expect(getByText('Reviewer (Site)')).toBeInTheDocument();
	});

	// Jest loads regeneratorRuntime, so only the source shows this failure.

	it('Use no async functions in the module, which 7.3 cannot run', () => {
		const files = (dir) =>
			fs
				.readdirSync(dir, {withFileTypes: true})
				.reduce(
					(all, entry) =>
						all.concat(
							entry.isDirectory()
								? files(path.join(dir, entry.name))
								: path.join(dir, entry.name)
						),
					[]
				);

		const root = path.resolve(
			'src/main/resources/META-INF/resources/designer/js'
		);

		expect(
			files(root).filter((file) =>
				/\basync\s*(\(|function|\w+\s*=>)|\bfunction\s*\*/.test(
					fs.readFileSync(file, 'utf8')
				)
			)
		).toEqual([]);
	});
});
