/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

const SKIPPED_ATTRIBUTES = /^(xmlns|xsi:)/;

function toObject(element) {
	const attrs = {};

	Array.from(element.attributes)
		.filter(({name}) => !SKIPPED_ATTRIBUTES.test(name))
		.sort((a, b) => a.name.localeCompare(b.name))
		.forEach(({name, value}) => {
			attrs[name] = value;
		});

	const children = [];
	let text = '';

	element.childNodes.forEach((node) => {
		if (node.nodeType === 1 && node.tagName !== 'metadata') {
			children.push(toObject(node));
		}
		else if (node.nodeType === 3 || node.nodeType === 4) {
			text += node.nodeValue;
		}
	});

	// Node order is not significant: the deserializer groups nodes by type.

	if (element.tagName === 'workflow-definition') {
		const key = ({children: [first], tag}) =>
			`${tag}:${first?.tag === 'name' ? first.text : ''}`;

		children.sort((a, b) => (key(a) < key(b) ? -1 : 1));
	}

	return {
		attrs,
		children,
		tag: element.tagName,
		text: text.replace(/\r\n?/g, '\n').trim(),
	};
}

/**
 * Parses an XML definition into a {tag, attrs, text, children} tree that
 * ignores <metadata>, namespace attributes, comments, CDATA wrapping and
 * whitespace-only text.
 */
export default function canonical(xml) {

	// jsdom's XML parser rejects a CRLF before the closing ">" of a tag.

	const doc = new DOMParser().parseFromString(
		xml.replace(/\r\n?/g, '\n'),
		'application/xml'
	);

	if (doc.getElementsByTagName('parsererror').length) {
		throw new Error('Invalid XML: ' + doc.documentElement.textContent);
	}

	return toObject(doc.documentElement);
}
