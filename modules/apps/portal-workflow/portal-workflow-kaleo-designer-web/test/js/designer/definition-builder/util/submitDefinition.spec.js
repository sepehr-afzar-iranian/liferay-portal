/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import submitDefinition from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/util/submitDefinition';

describe('submitDefinition', () => {
	afterEach(() => {
		jest.restoreAllMocks();
		document.body.innerHTML = '';
	});

	it('posts exactly the name, content and title inputs to the url', () => {
		const submitted = [];

		jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(
			function () {
				submitted.push(this);
			}
		);

		const content = '<workflow-definition>\n\t<name>ق & <x></name>\n';

		submitDefinition({
			content,
			name: 'Single Approver',
			portletNamespace: '_ns_',
			translations: {en_US: 'Review', fa_IR: 'بازبینی'},
			url: 'http://localhost/save',
			version: 3,
		});

		expect(submitted).toHaveLength(1);

		const [form] = submitted;

		expect(form.getAttribute('action')).toBe('http://localhost/save');
		expect(form.getAttribute('method')).toBe('post');
		expect(document.body.contains(form)).toBe(true);

		const inputs = Array.from(form.elements);

		expect(inputs.map((input) => input.name).sort()).toEqual([
			'_ns_content',
			'_ns_name',
			'_ns_title_en_US',
			'_ns_title_fa_IR',
			'_ns_version',
		]);
		inputs.forEach((input) => expect(input.type).toBe('hidden'));

		expect(form.elements['_ns_content'].value).toBe(content);
		expect(form.elements['_ns_name'].value).toBe('Single Approver');
		expect(form.elements['_ns_version'].value).toBe('3');
		expect(form.elements['_ns_title_en_US'].value).toBe('Review');
		expect(form.elements['_ns_title_fa_IR'].value).toBe('بازبینی');
	});
});
