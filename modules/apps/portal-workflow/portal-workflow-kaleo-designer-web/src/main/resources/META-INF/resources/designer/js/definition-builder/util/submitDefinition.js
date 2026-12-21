/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

/**
 * Posts the definition to the 7.3 Save/DeployWorkflowDefinitionMVCActionCommand,
 * which read `name`, `version`, `content` and the localized `title_<languageId>` params.
 * Hidden inputs keep the content's line breaks intact.
 */
export default function submitDefinition({
	content,
	name,
	portletNamespace,
	translations,
	url,
	version,
}) {
	const form = document.createElement('form');

	form.setAttribute('action', url);
	form.setAttribute('method', 'post');

	const values = {content, name};

	// Without it a failed submit reopens the page on version 0, which does not
	// exist.

	if (version !== undefined && version !== '') {
		values.version = String(version);
	}

	Object.keys(translations).forEach((languageId) => {
		values[`title_${languageId}`] = translations[languageId];
	});

	Object.keys(values).forEach((key) => {
		const input = document.createElement('input');

		input.name = portletNamespace + key;
		input.type = 'hidden';
		input.value = values[key];

		form.appendChild(input);
	});

	document.body.appendChild(form);

	form.submit();
}
