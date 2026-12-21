/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

/**
 * Removes the node with the given id together with every transition that
 * leaves or enters it, so no dangling transition reaches the XML.
 */
export default function removeNode(elements, id) {
	return elements.filter(
		(element) =>
			element.id !== id && element.source !== id && element.target !== id
	);
}
