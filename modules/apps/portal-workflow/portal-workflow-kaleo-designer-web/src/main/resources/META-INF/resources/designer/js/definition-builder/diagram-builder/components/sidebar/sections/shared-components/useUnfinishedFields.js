/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {useEffect} from 'react';

// Blocks Save and Publish while the panel shows something that is not stored.

export default function useUnfinishedFields(setErrors, unfinished) {
	useEffect(() => {
		if (!unfinished) {
			return;
		}

		// Indexes shift and identifiers can repeat, so use a unique mark.

		const mark = {};

		setErrors((previous) => ({
			...previous,
			unfinishedFields: [...(previous.unfinishedFields || []), mark],
		}));

		return () =>
			setErrors((previous) => ({
				...previous,
				unfinishedFields: (previous.unfinishedFields || []).filter(
					(unfinishedMark) => unfinishedMark !== mark
				),
			}));
	}, [setErrors, unfinished]);
}
