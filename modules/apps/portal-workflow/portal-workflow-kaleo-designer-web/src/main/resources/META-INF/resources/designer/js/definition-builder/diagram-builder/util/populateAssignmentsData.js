/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {populateSectionsData} from './lookup';

const populateAssignmentsData = (initialElements, setElements) => {
	initialElements.forEach(({data, id}) => {
		if (!data.assignments) {
			return;
		}

		populateSectionsData(data.assignments, (update) =>
			setElements((elements) =>
				elements.map((element) =>
					element.id === id && element.data.assignments
						? {
								...element,
								data: {
									...element.data,
									assignments: update(
										element.data.assignments
									),
								},
						  }
						: element
				)
			)
		);
	});
};

export default populateAssignmentsData;
