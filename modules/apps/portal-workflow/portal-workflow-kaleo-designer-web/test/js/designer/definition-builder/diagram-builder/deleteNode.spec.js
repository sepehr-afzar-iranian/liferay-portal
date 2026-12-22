/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import fs from 'fs';
import path from 'path';

import removeNode from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/util/removeNode';
import DeserializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import {xmlNamespace} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/constants';
import {serializeDefinition} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import findUnsupportedContent from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/unsupportedContent';

const xml = fs.readFileSync(
	path.join(
		__dirname,
		'../../../../dependencies/single-approver-definition.xml'
	),
	'utf8'
);

describe('deletingNodeRemovesItsTransitions', () => {
	it('removes incoming and outgoing transitions and still serializes to supported XML', () => {
		const deserializeUtil = new DeserializeUtil(xml);
		const elements = deserializeUtil.getElements();

		// `update` has both incoming and outgoing transitions.

		expect(
			elements.filter(
				(element) =>
					element.source === 'update' || element.target === 'update'
			).length
		).toBeGreaterThan(1);

		const remaining = removeNode(elements, 'update');

		expect(remaining.find((element) => element.id === 'update')).toBe(
			undefined
		);
		expect(
			remaining.filter(
				(element) =>
					element.source === 'update' || element.target === 'update'
			)
		).toEqual([]);

		const serialized = serializeDefinition(
			xmlNamespace,
			deserializeUtil.getMetadata(),
			remaining.filter((element) => element.type !== 'transition'),
			remaining.filter((element) => element.type === 'transition')
		);

		expect(serialized).not.toContain('<name>update</name>');
		expect(findUnsupportedContent(serialized)).toEqual([]);
	});

	it('keeps unrelated transitions and handles a self-loop', () => {
		const elements = [
			{id: 'a', position: {x: 0, y: 0}, type: 'task'},
			{id: 'b', position: {x: 0, y: 0}, type: 'task'},
			{id: 'c', position: {x: 0, y: 0}, type: 'task'},
			{id: 'a-b', source: 'a', target: 'b', type: 'transition'},
			{id: 'b-b', source: 'b', target: 'b', type: 'transition'},
			{id: 'b-c', source: 'b', target: 'c', type: 'transition'},
			{id: 'c-a', source: 'c', target: 'a', type: 'transition'},
		];

		expect(removeNode(elements, 'b').map(({id}) => id)).toEqual([
			'a',
			'c',
			'c-a',
		]);
	});

	it('makes another transition the default when the target of the default goes', () => {
		const deserializeUtil = new DeserializeUtil(xml);
		const elements = deserializeUtil.getElements();

		const remaining = removeNode(elements, 'approved');

		expect(
			remaining
				.filter((element) => element.source === 'review')
				.map(({data}) => [data.name, data.defaultEdge])
		).toEqual([['reject', true]]);

		const serialized = serializeDefinition(
			xmlNamespace,
			deserializeUtil.getMetadata(),
			remaining.filter((element) => element.type !== 'transition'),
			remaining.filter((element) => element.type === 'transition')
		);

		expect(findUnsupportedContent(serialized)).toEqual([]);
	});
});
