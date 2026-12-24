/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import ClayDropDown from '@clayui/drop-down';
import ClayIcon from '@clayui/icon';
import PropTypes from 'prop-types';
import React, {useState} from 'react';

// Stands in for 7.4's TranslationAdminSelector (frontend-js-components-web),
// which 7.3 does not have.

const flag = (languageId) => languageId.toLowerCase().replace('_', '-');

export default function TranslationSelector({
	displayNames = [],
	languageIds = [],
	onSelectedLanguageIdChange,
	selectedLanguageId,
}) {
	const [active, setActive] = useState(false);

	return (
		<ClayDropDown
			active={active}
			hasLeftSymbols
			onActiveChange={setActive}
			trigger={
				<ClayButton
					aria-label={Liferay.Language.get('language')}
					className="translation-button"
					displayType="secondary"
				>
					<ClayIcon symbol={flag(selectedLanguageId)} />

					<span className="d-block translation-label">
						{selectedLanguageId}
					</span>
				</ClayButton>
			}
		>
			<ClayDropDown.ItemList>
				{languageIds.map((languageId, index) => (
					<ClayDropDown.Item
						active={languageId === selectedLanguageId}
						key={languageId}
						onClick={() => {
							onSelectedLanguageIdChange(languageId);
							setActive(false);
						}}
						symbolLeft={flag(languageId)}
					>
						{displayNames[index] || languageId}
					</ClayDropDown.Item>
				))}
			</ClayDropDown.ItemList>
		</ClayDropDown>
	);
}

TranslationSelector.propTypes = {
	displayNames: PropTypes.arrayOf(PropTypes.string),
	languageIds: PropTypes.arrayOf(PropTypes.string),
	onSelectedLanguageIdChange: PropTypes.func.isRequired,
	selectedLanguageId: PropTypes.string.isRequired,
};
