/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

// What blocks saving is only in the open panel, and lost when it is left.

export default function confirmLeave(blockingError) {
	return (
		!blockingError?.errorType ||
		window.confirm(
			Liferay.Language.get(
				'you-have-unsaved-changes-do-you-want-to-proceed-without-saving'
			)
		)
	);
}
