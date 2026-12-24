/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

/**
 * Removes the node with the given id together with every transition that
 * leaves or enters it, so no dangling transition reaches the XML. The id may
 * also be that of a transition. A node that loses its default transition gets
 * its first remaining one as the default, or the engine could not leave it.
 */
export default function removeNode(elements, id) {
	const isRemoved = (element) =>
		element.id === id || element.source === id || element.target === id;

	const remaining = elements.filter((element) => !isRemoved(element));

	elements
		.filter((element) => element.data?.defaultEdge && isRemoved(element))
		.forEach(({source}) => {
			const siblings = remaining.filter(
				(element) => element.source === source
			);

			if (
				siblings.length &&
				!siblings.some(({data}) => data.defaultEdge)
			) {
				remaining[remaining.indexOf(siblings[0])] = {
					...siblings[0],
					data: {...siblings[0].data, defaultEdge: true},
				};
			}
		});

	return remaining;
}
