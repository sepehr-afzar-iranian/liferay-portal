/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayAlert from '@clayui/alert';
import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import {ClayInput} from '@clayui/form';
import ClayLayout from '@clayui/layout';
import {navigate} from 'frontend-js-web';
import PropTypes from 'prop-types';
import React, {useContext} from 'react';

import {DefinitionBuilderContext} from '../../../DefinitionBuilderContext';
import {defaultLanguageId} from '../../../constants';
import TranslationSelector from '../TranslationSelector';

// 7.3 port: Save/Publish hand over to the page's MVC actions (`onSubmit`)
// instead of the headless API, so the version-history panel, the redirect to
// the saved draft, the Groovy warning modal and the client-side variable/
// parameter validation are gone. A blocking error disables Save/Publish and
// is shown as an alert rather than a toast. Markup follows ClayToolbar
// (`nav.tbar > ul.tbar-nav > li.tbar-item`); @clayui/toolbar is not a
// dependency here.

const errorTitle = ({errorType}) => {
	if (errorType === 'duplicated') {
		return Liferay.Language.get(
			'you-have-the-same-name-in-two-nodes'
		).slice(0, -1);
	}
	else if (errorType === 'emptyField') {
		return Liferay.Language.get('some-fields-need-to-be-filled').slice(
			0,
			-1
		);
	}
	else {
		return Liferay.Language.get('error');
	}
};

export default function UpperToolbar({
	active = false,
	canPublish = true,
	cancelURL,
	displayNames,
	languageIds,
	onSubmit = () => {},
	onToggleView = () => {},
	readOnly = false,
	submitting = false,
	titleLanguageId = '',
}) {
	const {
		blockingError,
		definitionTitleTranslations,
		selectedLanguageId,
		setDefinitionTitleTranslations,
		setSelectedLanguageId,
		sourceView,
	} = useContext(DefinitionBuilderContext);

	// The source view posts its text as is and the server validates it, so a
	// diagram (sidebar) error does not block it there.

	const blocked = !sourceView && !!blockingError?.errorType;
	const languageId = selectedLanguageId || defaultLanguageId;

	// A title only in another language shows as the placeholder, not a copy.

	const fallbackTitle =
		definitionTitleTranslations?.[titleLanguageId] ||
		definitionTitleTranslations?.[
			Liferay.ThemeDisplay.getDefaultLanguageId?.()
		] ||
		Object.values(definitionTitleTranslations || {}).find(Boolean) ||
		Liferay.Language.get('untitled-workflow');
	const publishLabel = active
		? Liferay.Language.get('update')
		: Liferay.Language.get('publish');
	const viewLabel = sourceView
		? Liferay.Language.get('diagram-view')
		: Liferay.Language.get('source-view');

	return (
		<>
			<nav className="tbar upper-toolbar">
				<ClayLayout.ContainerFluid>
					<ul className="tbar-nav">
						<li className="tbar-item">
							<TranslationSelector
								displayNames={displayNames}
								languageIds={languageIds}
								onSelectedLanguageIdChange={
									setSelectedLanguageId
								}
								selectedLanguageId={languageId}
							/>
						</li>

						<li className="tbar-item tbar-item-expand">
							<ClayInput
								autoComplete="off"
								className="form-control-inline"
								disabled={readOnly}
								id="definition-title"
								onChange={({target: {value}}) => {
									setDefinitionTitleTranslations(
										(previous) => ({
											...previous,
											[languageId]: value,
										})
									);
								}}
								placeholder={fallbackTitle}
								type="text"
								value={
									definitionTitleTranslations?.[languageId] ||
									''
								}
							/>
						</li>

						<li className="tbar-item">
							<ClayButton
								displayType="secondary"
								onClick={() =>
									cancelURL
										? navigate(cancelURL)
										: window.history.back()
								}
							>
								{Liferay.Language.get('cancel')}
							</ClayButton>
						</li>

						{!active && (
							<li className="tbar-item">
								<ClayButton
									disabled={readOnly || blocked || submitting}
									displayType="secondary"
									onClick={() => onSubmit('save')}
								>
									{Liferay.Language.get('save')}
								</ClayButton>
							</li>
						)}

						{canPublish && (
							<li className="tbar-item">
								<ClayButton
									disabled={readOnly || blocked || submitting}
									displayType="primary"
									onClick={() => onSubmit('publish')}
								>
									{publishLabel}
								</ClayButton>
							</li>
						)}

						<li className="tbar-item">
							<ClayButtonWithIcon
								aria-label={viewLabel}
								displayType="secondary"
								onClick={onToggleView}
								symbol={sourceView ? 'rules' : 'code'}
								title={viewLabel}
							/>
						</li>
					</ul>
				</ClayLayout.ContainerFluid>
			</nav>

			{blocked && (
				<ClayAlert
					displayType="danger"
					title={errorTitle(blockingError)}
				>
					{blockingError.errorMessage}
				</ClayAlert>
			)}
		</>
	);
}

UpperToolbar.propTypes = {
	active: PropTypes.bool,
	canPublish: PropTypes.bool,
	cancelURL: PropTypes.string,
	displayNames: PropTypes.arrayOf(PropTypes.string),
	languageIds: PropTypes.arrayOf(PropTypes.string),
	onSubmit: PropTypes.func,
	onToggleView: PropTypes.func,
	readOnly: PropTypes.bool,
	submitting: PropTypes.bool,
	titleLanguageId: PropTypes.string,
};
