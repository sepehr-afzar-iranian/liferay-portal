/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import dagre from 'dagre';
import {isEdge, isNode} from 'react-flow-renderer';

const NODE_HEIGHT = 74;
const NODE_WIDTH = 254;

/**
 * True when two nodes' boxes overlap at the rendered node size. Stored xy from
 * 7.3 (made for small nodes) usually does.
 */
export function nodesOverlap(elements) {
	const nodes = elements.filter(isNode);

	return nodes.some((a, index) =>
		nodes.slice(index + 1).some(
			(b) =>
				Math.abs(a.position.x - b.position.x) < NODE_WIDTH &&
				Math.abs(a.position.y - b.position.y) < NODE_HEIGHT
		)
	);
}

/**
 * Positions the nodes top-to-bottom with dagre and returns new elements.
 * Used for definitions that carry no xy metadata.
 */
export default function layoutElements(elements) {
	const graph = new dagre.graphlib.Graph();

	graph.setDefaultEdgeLabel(() => ({}));
	graph.setGraph({nodesep: 80, rankdir: 'TB', ranksep: 100});

	elements.forEach((element) => {
		if (isNode(element)) {
			graph.setNode(element.id, {
				height: NODE_HEIGHT,
				width: NODE_WIDTH,
			});
		}
		else if (isEdge(element)) {
			graph.setEdge(element.source, element.target);
		}
	});

	dagre.layout(graph);

	return elements.map((element) => {
		if (!isNode(element)) {
			return element;
		}

		const {x, y} = graph.node(element.id);

		// dagre returns node centers; react-flow wants the top-left corner.

		return {
			...element,
			position: {x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2},
		};
	});
}
