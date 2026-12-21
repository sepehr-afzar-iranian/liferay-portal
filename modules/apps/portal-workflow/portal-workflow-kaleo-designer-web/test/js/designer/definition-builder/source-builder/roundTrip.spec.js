/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fs from 'fs';
import path from 'path';

import DeserializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {serializeDefinition} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import {xmlNamespace} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/constants';
import canonical from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/canonicalXML';

const DEPENDENCIES = path.join(__dirname, '../../../../dependencies');
const OUTPUT = path.join(__dirname, '../../../../output');

// Fixtures that cannot round trip on 7.3, with the reason.

const EXCLUDED = {
	// 7.4 <labels> elements are not part of the 7.3 schema.
	'same-name-transitions-workflow-definition.xml': 'uses <labels>',

	// Not XML: contains [$PLACEHOLDER$] tokens filled in by test helpers.
	'review-task-workflow-definition.xml': 'template with placeholders',

	// <task-forms>, <timers> and <script-required-contexts> are not read by
	// the schema, so they would be dropped on save.
	'unsupported-elements-workflow-definition.xml':
		'unsupported → read-only diagram (Task 4)',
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

	describe('fix round 1', () => {
		const wrap = (nodes) => `<?xml version="1.0"?>
<workflow-definition xmlns="urn:liferay.com:liferay-workflow_7.3.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:liferay.com:liferay-workflow_7.3.0 http://www.liferay.com/dtd/liferay-workflow-definition_7_3_0.xsd">
	<name>Fix</name>
	<version>1</version>${nodes}
</workflow-definition>`;

		const task = (name, actions = '', metadata = '') => `
	<task>
		<name>${name}</name>${metadata}${actions}
		<assignments><user /></assignments>
		<transitions>
			<transition><name>done</name><target>end</target><default>true</default></transition>
		</transitions>
	</task>`;

		const END = `
	<state><name>end</name><metadata><![CDATA[{"terminal": true, "xy": [1, 1]}]]></metadata></state>`;

		it('reports a parse error instead of looking empty', () => {
			const deserializeUtil = new DeserializeUtil('<workflow-definition>');

			expect(deserializeUtil.getError()).toEqual(expect.any(String));
			expect(deserializeUtil.getElements()).toEqual([]);

			expect(new DeserializeUtil(wrap(END)).getError()).toBeNull();
		});

		it('round trips scripts that used to be rejected', () => {
			const script = [
				'def once=true',
				'el.addEventListener("x", f); el.innerHTML = "<b>"',
				'<% asp %> <?php echo 1 ?> <script>x</script>',
				'<metadata>not metadata</metadata>',
			].join('\n');

			const xml = wrap(
				task(
					'T',
					`<actions><action><name>a</name><script><![CDATA[${script}]]></script><script-language>groovy</script-language><execution-type>onEntry</execution-type></action></actions>`
				) + END
			);

			const out = roundTrip(xml);

			save('rejected-scripts.xml', out);

			expect(new DeserializeUtil(xml).getError()).toBeNull();
			expect(canonical(out)).toEqual(canonical(xml));
		});

		it('keeps three same-tag leaves and zero coordinates', () => {
			const xml = wrap(
				task(
					'T',
					`<actions><notification><name>n</name><template>x</template><template-language>freemarker</template-language><notification-type>email</notification-type><notification-type>im</notification-type><notification-type>user-notification</notification-type><recipients><assignees /></recipients><execution-type>onEntry</execution-type></notification></actions>`,
					'<metadata><![CDATA[{"xy": [0, 0]}]]></metadata>'
				) + END
			);

			const out = roundTrip(xml);

			save('three-leaves.xml', out);

			expect(canonical(out)).toEqual(canonical(xml));
			expect(
				new DeserializeUtil(xml)
					.getElements()
					.find((element) => element.id === 'T').position
			).toEqual({x: 0, y: 0});
		});

		it('tolerates metadata without xy', () => {
			const xml = wrap(
				task('T', '', '<metadata><![CDATA[{}]]></metadata>') + END
			);

			const position = new DeserializeUtil(xml)
				.getElements()
				.find((element) => element.id === 'T').position;

			expect(typeof position.x).toBe('number');
			expect(typeof position.y).toBe('number');
		});
	});
});
