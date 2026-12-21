/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {render, wait} from '@testing-library/react';
import fs from 'fs';
import path from 'path';
import React, {useContext} from 'react';

import {DefinitionBuilderContext} from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/DefinitionBuilderContext';
import DiagramBuilder from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/DiagramBuilder';
import layoutElements from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/diagram-builder/util/layoutElements';
import DeserializeUtil from '../../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/deserializeUtil';
import MockDefinitionBuilderContext from '../../../../mock/MockDefinitionBuilderContext';

const read = (file) =>
	fs.readFileSync(
		path.join(__dirname, '../../../../dependencies', file),
		'utf8'
	);

const WITH_METADATA = read('single-approver-definition.xml');

// The stock fixture has <metadata> (xy) on every node; strip it.

const WITHOUT_METADATA = WITH_METADATA.replace(
	/<metadata>[\s\S]*?<\/metadata>/g,
	''
);

let latestElements = [];

function Probe() {
	latestElements = useContext(DefinitionBuilderContext).elements;

	return null;
}

function renderBuilder(content) {
	render(
		<MockDefinitionBuilderContext mockElements={[]}>
			<Probe />

			<DiagramBuilder content={content} />
		</MockDefinitionBuilderContext>
	);
}

const nodesOf = (elements) =>
	elements.filter((element) => element.type !== 'transition');

describe('DiagramBuilder layout', () => {
	it('autoLayoutWhenNoMetadata', async () => {
		renderBuilder(WITHOUT_METADATA);

		await wait(() => expect(nodesOf(latestElements).length).toBe(4));

		const nodes = nodesOf(latestElements);

		nodes.forEach(({position}) => {
			expect(typeof position.x).toBe('number');
			expect(typeof position.y).toBe('number');
			expect(Number.isNaN(position.x + position.y)).toBe(false);
		});

		expect(
			new Set(nodes.map(({position}) => `${position.x},${position.y}`))
				.size
		).toBe(nodes.length);

		// Positions come from dagre, not from the deserializer's random ones.

		const expected = nodesOf(
			layoutElements(new DeserializeUtil(WITHOUT_METADATA).getElements())
		);

		nodes.forEach((node) => {
			expect(node.position).toEqual(
				expected.find(({id}) => id === node.id).position
			);
		});
	});

	it('keepsPositionsWhenMetadataHasXY', async () => {
		renderBuilder(WITH_METADATA);

		await wait(() => expect(nodesOf(latestElements).length).toBe(4));

		const created = latestElements.find(({id}) => id === 'created');

		expect(created.position).toEqual({x: 36, y: 51});
	});

	it('laysOutOnlyNodesWithoutXY', async () => {
		// Drop the metadata of `review` only; the other nodes keep their xy.

		const mixed = WITH_METADATA.replace(
			/(<name>review<\/name>\s*)<metadata>[\s\S]*?<\/metadata>/,
			'$1'
		);

		expect(mixed).not.toBe(WITH_METADATA);

		renderBuilder(mixed);

		await wait(() => expect(nodesOf(latestElements).length).toBe(4));

		const original = nodesOf(new DeserializeUtil(WITH_METADATA).getElements());
		const nodes = nodesOf(latestElements);

		nodes.forEach((node) => {
			const before = original.find(({id}) => id === node.id).position;

			if (node.id === 'review') {
				expect(typeof node.position.x).toBe('number');
				expect(typeof node.position.y).toBe('number');
				expect(node.position).not.toEqual(before);
			}
			else {
				expect(node.position).toEqual(before);
			}
		});

		expect(
			new Set(nodes.map(({position}) => `${position.x},${position.y}`)).size
		).toBe(nodes.length);
	});
});
