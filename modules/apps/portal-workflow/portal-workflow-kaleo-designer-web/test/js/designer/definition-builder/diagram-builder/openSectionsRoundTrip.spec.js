/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {act, cleanup, render} from '@testing-library/react';
import fs from 'fs';
import path from 'path';
import React, {useContext} from 'react';

import {DiagramBuilderContext} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/DiagramBuilderContext';
import DeserializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {serializeDefinition} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import {xmlNamespace} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/constants';
import MockDefinitionBuilderContext from '../../../../mock/MockDefinitionBuilderContext';
import MockDiagramBuilderContext from '../../../../mock/MockDiagramBuilderContext';

const SECTIONS = {
	Actions: require('../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/actions/Actions')
		.default,
	Assignments: require('../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/assignments/Assignments')
		.default,
	Notifications: require('../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/notifications/Notifications')
		.default,
	Timers: require('../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/components/sidebar/sections/timers/Timers')
		.default,
};

// Same exclusions as source-builder/roundTrip.spec.js.

const EXCLUDED = [
	'same-name-transitions-workflow-definition.xml',
	'review-task-workflow-definition.xml',
	'unsupported-elements-workflow-definition.xml',
];

const FILES = fs
	.readdirSync(path.join(__dirname, '../../../../dependencies'))
	.filter((file) => file.endsWith('.xml') && !EXCLUDED.includes(file));

function ser(d, elements) {
	return serializeDefinition(
		xmlNamespace,
		d.getMetadata(),
		elements.filter((e) => e.type !== 'transition'),
		elements.filter((e) => e.type === 'transition')
	);
}

// Opens every node in turn, which takes over 5 seconds on a busy machine.

jest.setTimeout(30000);

describe('open+close', () => {
	afterEach(cleanup);
	for (const file of FILES) {
		for (const name of Object.keys(SECTIONS)) {
			it(file + ' ' + name, async () => {
				const xml = fs.readFileSync(
					path.join(__dirname, '../../../../dependencies', file),
					'utf8'
				);
				const d = new DeserializeUtil(xml);
				const elements = d.getElements();
				const base = ser(d, elements);
				const diffs = [];
				for (const node of elements.filter(
					(e) => e.type !== 'transition'
				)) {
					if (name === 'Assignments' && !node.data.assignments)
						continue;
					if (name === 'Timers' && !node.data.taskTimers) continue;
					if (name === 'Actions' && !node.data.actions) continue;
					if (name === 'Notifications' && !node.data.notifications)
						continue;
					let current;
					const Probe = () => {
						({selectedItem: current} = useContext(
							DiagramBuilderContext
						));
						return null;
					};
					const Comp = SECTIONS[name];
					const copy = JSON.parse(JSON.stringify(node));
					render(
						<MockDefinitionBuilderContext>
							<MockDiagramBuilderContext mockSelectedNode={node}>
								<Probe />
								<Comp
									errors={{}}
									sections={[]}
									setContentName={jest.fn()}
									setErrors={jest.fn()}
								/>
							</MockDiagramBuilderContext>
						</MockDefinitionBuilderContext>
					);
					await act(() => new Promise((r) => setTimeout(r, 100)));
					const after = ser(
						d,
						elements.map((e) =>
							e.id === node.id ? {...e, data: current.data} : e
						)
					);
					if (after !== base) {
						const a = base.split('\n'),
							b = after.split('\n');
						const lines = [];
						for (let i = 0; i < Math.max(a.length, b.length); i++)
							if (a[i] !== b[i]) {
								lines.push('- ' + a[i] + '\n+ ' + b[i]);
								if (lines.length > 400) break;
							}
						diffs.push(node.id + ':\n' + lines.join('\n'));
					}
					cleanup();
				}
				if (diffs.length)
					console.log(file + ' ' + name + '\n' + diffs.join('\n'));
				expect(diffs).toEqual([]);
			});
		}
	}
});
