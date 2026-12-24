/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {cleanup, fireEvent, render, wait} from '@testing-library/react';
import React, {useState} from 'react';

import SourceBuilder from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/SourceBuilder';

const Host = ({readOnly}) => {
	const [value, setValue] = useState('<workflow-definition/>');

	return (
		<SourceBuilder onChange={setValue} readOnly={readOnly} value={value} />
	);
};

const editorText = (container) =>
	container.querySelector('.CodeMirror').CodeMirror.getValue();

describe('SourceBuilder import a file', () => {
	afterEach(cleanup);

	it('puts the chosen file text in the source editor', async () => {
		const xml =
			'<workflow-definition><name>Imported</name></workflow-definition>';

		const {container} = render(<Host />);

		fireEvent.change(container.querySelector('input[type="file"]'), {
			target: {files: [new File([xml], 'definition.xml')]},
		});

		await wait(() => expect(editorText(container)).toBe(xml));
	});

	it('offers no import when read-only', () => {
		const {container} = render(<Host readOnly />);

		expect(container.querySelector('input[type="file"]')).toBeNull();
	});
});
