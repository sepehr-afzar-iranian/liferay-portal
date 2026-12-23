/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fs from 'fs';
import path from 'path';

import * as serializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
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

	it('reports only the lost recipients of a timer notification', () => {
		const definition = (recipients) =>
			`<workflow-definition><name>N</name><version>1</version><task><name>T</name><assignments><user /></assignments><task-timers><task-timer><name>t</name><delay><duration>1</duration><scale>day</scale></delay><timer-actions><timer-notification><name>n</name><template>x</template><template-language>text</template-language><notification-type>email</notification-type>${recipients}</timer-notification></timer-actions></task-timer></task-timers></task></workflow-definition>`;

		[
			'',
			'<recipients />',
			'<recipients><user /></recipients>',
			'<recipients receptionType="cc"><user /></recipients>',
			'<recipients><user /></recipients><recipients receptionType="cc"><user /></recipients>',
			'<recipients><roles><role><role-type></role-type><name>Administrator</name></role></roles></recipients>',
		].forEach((recipients) =>
			expect(findUnsupportedContent(definition(recipients))).toEqual([])
		);

		[
			'<recipients><user /><user><email-address>a@liferay.com</email-address></user></recipients>',
			'<recipients><user /><address>a@liferay.com</address></recipients>',
		].forEach((recipients) =>
			expect(findUnsupportedContent(definition(recipients))).not.toEqual(
				[]
			)
		);
	});

	it('reports a changed and an added attribute', () => {
		const serialize = serializeUtil.serializeDefinition;

		[
			['receptionType="bcc"', 'receptionType="cc"'],
			[' receptionType="bcc"', ''],
		].forEach(([saved, stored]) => {
			const spy = jest
				.spyOn(serializeUtil, 'serializeDefinition')
				.mockImplementation((...args) =>
					serialize(...args).replace(
						stored || '<recipients',
						stored ? saved : '<recipients' + saved
					)
				);

			const content = `<workflow-definition><name>N</name><version>1</version><state><name>s</name><actions><notification><name>n</name><template>x</template><template-language>text</template-language><notification-type>email</notification-type><recipients ${stored}><user /></recipients><execution-type>onEntry</execution-type></notification></actions></state></workflow-definition>`;

			expect(findUnsupportedContent(content)).toEqual([
				'state[name=s]/actions/notification[name=n]/recipients/@receptionType',
			]);

			spy.mockRestore();
		});
	});

	it('returns a single entry for unparseable content', () => {
		expect(findUnsupportedContent('<workflow-definition>')).toEqual([
			'(parse error)',
		]);
	});

	it('reports a version that saving would truncate', () => {
		const xml = read('single-approver-definition.xml').replace(
			/<version>\d+<\/version>/,
			'<version>1.5</version>'
		);

		expect(xml).toContain('<version>1.5</version>');
		expect(findUnsupportedContent(xml)).toEqual(['version']);
	});

	// Guard: parseActions keeps per-action arrays aligned, so an action
	// omitting an optional child must not shift values of the next one.

	it('keeps action values aligned when the first action omits children', () => {
		const action = (name, extra) =>
			`<action><name>${name}</name>${extra}<script><![CDATA[x]]></script><script-language>groovy</script-language><execution-type>onEntry</execution-type></action>`;

		const xml = `<?xml version="1.0"?>
<workflow-definition xmlns="urn:liferay.com:liferay-workflow_7.3.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:liferay.com:liferay-workflow_7.3.0 http://www.liferay.com/dtd/liferay-workflow-definition_7_3_0.xsd">
	<name>Aligned</name>
	<version>1</version>
	<task>
		<name>T</name>
		<actions>${action('a', '')}${action(
			'b',
			'<description>d</description><priority>5</priority>'
		)}</actions>
		<assignments><user /></assignments>
		<transitions>
			<transition><name>done</name><target>end</target><default>true</default></transition>
		</transitions>
	</task>
	<state><name>end</name></state>
</workflow-definition>`;

		expect(findUnsupportedContent(xml)).not.toContain('(parse error)');
		expect(findUnsupportedContent(xml)).toEqual([]);
	});

	it('returns a failure entry when the round trip throws', () => {
		const spy = jest
			.spyOn(serializeUtil, 'serializeDefinition')
			.mockImplementation(() => {
				throw new Error('boom');
			});

		expect(
			findUnsupportedContent(read('single-approver-definition.xml'))
		).toEqual(['(round trip failed)']);

		spy.mockRestore();
	});
});
