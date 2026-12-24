/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import canonical from './canonicalXML';
import {xmlNamespace} from './constants';
import DeserializeUtil from './deserializeUtil';
import {serializeDefinition} from './serializeUtil';

const label = ({children: [first], tag}) =>
	first?.tag === 'name' ? `${tag}[name=${first.text}]` : tag;

// Collects what is in `input` but not in `output`. Children are matched by
// label, in order. A matched element whose canonical text differs is reported
// by its own path (e.g. `version`): saving would change its value.

function diff(input, output, prefix, found) {
	if (prefix && input.text !== output.text) {
		found.add(prefix);
	}

	Object.keys({...input.attrs, ...output.attrs}).forEach((name) => {
		if (input.attrs[name] !== output.attrs[name]) {
			found.add(`${prefix}/@${name}`);
		}
	});

	const available = {};

	output.children.forEach((child) => {
		(available[label(child)] = available[label(child)] || []).push(child);
	});

	input.children.forEach((child) => {
		const path = `${prefix}/${label(child)}`;
		const match = available[label(child)]?.shift();

		if (match) {
			diff(child, match, path, found);
		}
		else {
			found.add(path);
		}
	});
}

/**
 * Returns sorted unique paths of elements/attributes in `content` that are
 * lost or changed by a deserialize + serialize round trip, and of attributes
 * that it adds.
 * Unparseable content gives ['(parse error)']; a throw gives
 * ['(round trip failed)'].
 */
export default function findUnsupportedContent(content) {
	try {
		const deserializeUtil = new DeserializeUtil(content);

		if (deserializeUtil.getError()) {
			return ['(parse error)'];
		}

		const elements = deserializeUtil.getElements();

		const output = serializeDefinition(
			xmlNamespace,
			deserializeUtil.getMetadata(),
			elements.filter((element) => element.type !== 'transition'),
			elements.filter((element) => element.type === 'transition')
		);

		const found = new Set();

		diff(canonical(content), canonical(output), '', found);

		return Array.from(found)
			.map((path) => path.slice(1))
			.sort();
	}
	catch (error) {
		if (process.env.NODE_ENV === 'development') {
			console.error(error);
		}

		return ['(round trip failed)'];
	}
}
