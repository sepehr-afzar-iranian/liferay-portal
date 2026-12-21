/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fs from 'fs';
import path from 'path';

import DeserializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {serializeDefinition} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import {xmlNamespace} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/constants';
import canonical from '../../../../utils/canonicalXML';

const DEPENDENCIES = path.join(__dirname, '../../../../dependencies');
const OUTPUT = path.join(__dirname, '../../../../output');

// Fixtures that cannot round trip on 7.3, with the reason.

const EXCLUDED = {
	// 7.4 <labels> elements are not part of the 7.3 schema.
	'same-name-transitions-workflow-definition.xml': 'uses <labels>',

	// Not XML: contains [$PLACEHOLDER$] tokens filled in by test helpers.
	'review-task-workflow-definition.xml': 'template with placeholders',

	// An empty <recipients/> is normalized to <recipients><user/></recipients>
	// (see "normalizesEmptyRecipients").
	'recipients-with-no-reception-type-workflow-definition.xml': 'normalized',
	'recipients-with-reception-type-bcc-workflow-definition.xml': 'normalized',
};

function roundTrip(xml) {
	const deserializeUtil = new DeserializeUtil(xml);
	const elements = deserializeUtil.getElements();

	return serializeDefinition(
		xmlNamespace,
		deserializeUtil.getMetadata(),
		elements.filter((element) => element.type !== 'transition'),
		elements.filter((element) => element.type === 'transition')
	);
}

// Inputs that are not valid against the 7.3 schema themselves (no nodes, or
// tasks without <assignments>), so their output is not XSD checked.

const NOT_SCHEMA_VALID = [
	'metadata-only-workflow-definition.xml',
	'recipients-with-assignees-workflow-definition.xml',
	'recipients-with-no-reception-type-workflow-definition.xml',
	'recipients-with-reception-type-bcc-workflow-definition.xml',
	'recipients-with-user-workflow-definition.xml',
];

function save(name, out) {
	if (NOT_SCHEMA_VALID.includes(name)) {
		return;
	}

	fs.mkdirSync(OUTPUT, {recursive: true});
	fs.writeFileSync(path.join(OUTPUT, name), out);
}

describe('source builder round trip', () => {
	fs.readdirSync(DEPENDENCIES)
		.filter((file) => file.endsWith('.xml') && !EXCLUDED[file])
		.forEach((file) => {
			it(`round trips ${file}`, () => {
				const xml = fs.readFileSync(
					path.join(DEPENDENCIES, file),
					'utf8'
				);

				const out = roundTrip(xml);

				save(file, out);

				expect(out).toContain('liferay-workflow_7.3.0');
				expect(out).not.toContain('7.4.0');
				expect(canonical(out)).toEqual(canonical(xml));
			});
		});

	it('roundTripsSameNameTransitions', () => {
		const xml = fs
			.readFileSync(
				path.join(
					DEPENDENCIES,
					'same-name-transitions-workflow-definition.xml'
				),
				'utf8'
			)
			.replace(/<labels>[\s\S]*?<\/labels>/g, '');

		const out = roundTrip(xml);

		save('same-name-transitions-workflow-definition.xml', out);

		// Two transitions of the same node cannot share a name in Kaleo, so
		// the deserializer deliberately renames the second one.

		const RENAMED = 'Parent Task_transitionName_Child Task 2';

		expect(out).toContain(`<name>${RENAMED}</name>`);

		const names = (doc) =>
			Array.from(
				new DOMParser()
					.parseFromString(doc.replace(/\r\n?/g, '\n'), 'application/xml')
					.getElementsByTagName('name')
			)
				.filter((name) => name.parentNode.tagName === 'transition')
				.map((name) => name.textContent);

		expect(names(xml)).toHaveLength(5);
		expect(names(out)).toHaveLength(5);
		expect(names(out).filter((name) => name === 'transitionName')).toHaveLength(4);

		expect(
			canonical(out.replace(RENAMED, 'transitionName'))
		).toEqual(canonical(xml));
	});

	it.each([
		'recipients-with-no-reception-type-workflow-definition.xml',
		'recipients-with-reception-type-bcc-workflow-definition.xml',
	])('normalizesEmptyRecipients %s', (file) => {
		const xml = fs.readFileSync(path.join(DEPENDENCIES, file), 'utf8');

		const out = roundTrip(xml);

		save(file, out);

		expect(canonical(out)).toEqual(
			canonical(
				xml.replace(/(<recipients[^>]*>)<\/recipients>/, '$1<user /></recipients>')
			)
		);
	});

	it('roundTripsSpecialCharacters', () => {
		const xml = `<?xml version="1.0"?>
<workflow-definition xmlns="urn:liferay.com:liferay-workflow_7.3.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:liferay.com:liferay-workflow_7.3.0 http://www.liferay.com/dtd/liferay-workflow-definition_7_3_0.xsd">
	<name>Special</name>
	<version>1</version>
	<state>
		<name>start</name>
		<metadata><![CDATA[{"xy": [1, 2]}]]></metadata>
		<initial>true</initial>
		<transitions>
			<transition>
				<name>بررسی &amp; &lt;تأیید&gt;</name>
				<target>بررسی &amp; &lt;تأیید&gt;</target>
				<default>true</default>
			</transition>
		</transitions>
	</state>
	<task>
		<name>بررسی &amp; &lt;تأیید&gt;</name>
		<description>"quoted" &amp; &lt;described&gt;</description>
		<metadata><![CDATA[{"xy": [3, 4]}]]></metadata>
		<actions>
			<action>
				<name>run</name>
				<script><![CDATA[println "a]]]]><![CDATA[> b"]]></script>
				<script-language>groovy</script-language>
				<execution-type>onEntry</execution-type>
			</action>
		</actions>
		<assignments>
			<user />
		</assignments>
		<transitions>
			<transition>
				<name>done</name>
				<target>end</target>
				<default>true</default>
			</transition>
		</transitions>
	</task>
	<state>
		<name>end</name>
		<metadata><![CDATA[{"terminal": true, "xy": [5, 6]}]]></metadata>
	</state>
</workflow-definition>`;

		const out = roundTrip(xml);

		save('special-characters.xml', out);

		expect(canonical(out)).toEqual(canonical(xml));
	});
});
