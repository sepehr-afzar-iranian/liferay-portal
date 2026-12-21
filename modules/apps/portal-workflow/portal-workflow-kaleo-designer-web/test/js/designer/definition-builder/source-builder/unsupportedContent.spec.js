/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fs from 'fs';
import path from 'path';

import findUnsupportedContent from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/unsupportedContent';

const DEPENDENCIES = path.join(__dirname, '../../../../dependencies');

const read = (file) =>
	fs.readFileSync(path.join(DEPENDENCIES, file), 'utf8');

// Same exclusions as roundTrip.spec.js: those fixtures are not round-tripped.
// Placeholder template is not XML, and same-name-transitions only differs by
// <labels> (a lost element) so it is asserted non-empty below.

const NOT_XML = ['review-task-workflow-definition.xml'];
const UNSUPPORTED = 'unsupported-elements-workflow-definition.xml';
const LABELS = 'same-name-transitions-workflow-definition.xml';

describe('findUnsupportedContent', () => {
	fs.readdirSync(DEPENDENCIES)
		.filter(
			(file) =>
				file.endsWith('.xml') &&
				![...NOT_XML, UNSUPPORTED, LABELS].includes(file)
		)
		.forEach((file) => {
			it(`reports nothing for ${file}`, () => {
				expect(findUnsupportedContent(read(file))).toEqual([]);
			});
		});

	it('reports task-forms, timers and script-required-contexts', () => {
		const paths = findUnsupportedContent(read(UNSUPPORTED)).join('\n');

		expect(paths).toContain('task-forms');
		expect(paths).toContain('timers');
		expect(paths).toContain('script-required-contexts');
	});

	// <labels> is a 7.4 element and is dropped on save.

	it('reports <labels> in the same-name fixture', () => {
		const paths = findUnsupportedContent(read(LABELS));

		expect(paths.length).toBeGreaterThan(0);
		expect(paths.join('\n')).toContain('labels');
	});

	it('reports an unknown child of a task', () => {
		const xml = read('single-approver-definition.xml').replace(
			/(<task>\s*<name>review<\/name>)/,
			'$1<foo>x</foo>'
		);

		expect(xml).toContain('<foo>');
		expect(findUnsupportedContent(xml)).toEqual(['task[name=review]/foo']);
	});

	it('reports an added http-request node', () => {
		const xml = read('single-approver-definition.xml').replace(
			'</workflow-definition>',
			'<http-request><name>h</name></http-request></workflow-definition>'
		);

		expect(findUnsupportedContent(xml)).toEqual([
			'http-request[name=h]',
		]);
	});

	it('returns a single entry for unparseable content', () => {
		expect(findUnsupportedContent('<workflow-definition>')).toEqual([
			'(parse error)',
		]);
	});
});
