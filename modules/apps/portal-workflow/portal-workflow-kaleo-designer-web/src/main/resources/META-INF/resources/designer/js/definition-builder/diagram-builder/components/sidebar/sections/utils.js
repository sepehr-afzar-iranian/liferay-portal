/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {isIdDuplicated} from '../utils';
export function checkLabelErrors(errors, target) {
	if (target.value.trim() === '') {
		return {...errors, label: true};
	}
	else {
		return {...errors, label: false};
	}
}
export function checkIdErrors(elements, errors, target) {
	if (target.value.trim() === '') {
		return {
			...errors,
			id: {duplicated: false, empty: true},
		};
	}
	else {
		if (isIdDuplicated(elements, target.value.trim())) {
			return {
				...errors,
				id: {duplicated: true, empty: false},
			};
		}
		else {
			return {
				...errors,
				id: {duplicated: false, empty: false},
			};
		}
	}
}
export function getUpdatedDataItem(field, selectedItem, target) {
	return {
		...selectedItem,
		data: {
			...selectedItem.data,
			[field]: target.value,
		},
	};
}
export function getUpdatedLabelItem(key, selectedItem, target) {
	return {
		...selectedItem,
		data: {
			...selectedItem.data,
			label: {
				...selectedItem.data.label,
				[key]: target.value,
			},
		},
	};
}
export function sortElements(array, property) {
	array.sort((a, b) => (a[property] > b[property] ? 1 : -1));
}
