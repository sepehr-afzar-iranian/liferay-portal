/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

const HTML_ESCAPES = {
	'"': '&quot;',
	'&': '&amp;',
	'\'': '&#39;',
	'/': '&#x2F;',
	'<': '&lt;',
	'>': '&gt;',
	'`': '&#x60;',
};

function escapeHTML(value) {
	return String(value).replace(/["&'/<>`]/g, (char) => HTML_ESCAPES[char]);
}

function uuidv4() {
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
		const random = (Math.random() * 16) | 0;

		return (char === 'x' ? random : (random & 0x3) | 0x8).toString(16);
	});
}

// Readable names such as task-1, since the name is what the workflow stores.

function getUniqueName(type, names) {
	let index = 1;

	while (names.includes(`${type}-${index}`)) {
		index++;
	}

	return `${type}-${index}`;
}

// Same {0}-style placeholder replacement as Liferay.Util.sub.

function sub(template, ...args) {
	const values = Array.isArray(args[0]) ? args[0] : args;

	return String(template).replace(/\{(\d+)\}/g, (match, index) =>
		index in values ? values[index] : match
	);
}

export {escapeHTML, getUniqueName, sub, uuidv4};
