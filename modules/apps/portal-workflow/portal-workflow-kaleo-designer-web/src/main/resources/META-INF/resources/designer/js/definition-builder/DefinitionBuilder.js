/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayAlert from '@clayui/alert';
import classNames from 'classnames';
import {fetch} from 'frontend-js-web';
import PropTypes from 'prop-types';
import React, {useEffect, useRef, useState} from 'react';
import {ReactFlowProvider, isEdge, isNode} from 'react-flow-renderer';

import {DefinitionBuilderContextProvider} from './DefinitionBuilderContext';
import {defaultLanguageId} from './constants';
import DiagramBuilder from './diagram-builder/DiagramBuilder';
import {defaultNodes} from './diagram-builder/components/nodes/utils';
import UpperToolbar from './shared/components/toolbar/UpperToolbar';
import SourceBuilder from './source-builder/SourceBuilder';
import {xmlNamespace} from './source-builder/constants';
import DeserializeUtil from './source-builder/deserializeUtil';
import {serializeDefinition} from './source-builder/serializeUtil';
import findUnsupportedContent from './source-builder/unsupportedContent';
import submitDefinition from './util/submitDefinition';

/**
 * Props contract (edit_workflow_definition.jsp). Every prop is optional, so
 * the page renders an empty new workflow when one is missing.
 *
 * - active: boolean. The definition is published: Publish reads "update" and
 *   Save is hidden. Default false.
 * - canPublish: boolean. Show Publish/Update. Default true.
 * - cancelURL: string. Where Cancel goes; the previous page when missing.
 * - content: string. The stored definition XML; '' for a new workflow.
 * - defaultLanguageId: string. The title's own default locale (from the title
 *   XML); only picks which translation shows as the title placeholder. ''
 *   for a new workflow.
 * - displayNames: string[]. Display names matching `languageIds`.
 * - languageIds: string[]. Locales offered for the title. Default
 *   [defaultLanguageId].
 * - name: string. The stored definition name, posted back as `name` (it can
 *   differ from the XML <name>); '' for a new workflow.
 * - portalDefaultLanguageId: string. The locale in which publishing requires a
 *   title.
 * - portletNamespace: string. Prefix of the posted parameters.
 * - publishURL: string. The deploy action URL.
 * - readOnly: boolean. View only: nothing is editable and Save/Publish are
 *   disabled. Default false.
 * - saveURL: string. The save action URL.
 * - sessionTimeout: number. Seconds until the server ends an idle session; 0 or
 *   less if it never does. Default 0.
 * - translations: {[languageId]: string}. The title per locale, posted as
 *   `title_<languageId>`.
 * - version: string|number. Written to <version> when the XML has none.
 *
 * defaultLanguageId comes from ThemeDisplay (./constants), not from props.
 */

const PARSE_ERROR = '(parse error)';

// Content that parses but makes DeserializeUtil throw; the diagram must never
// load it (a throw in its effect would unmount the whole page).

const ROUND_TRIP_FAILED = '(round trip failed)';

const diagramCannotLoad = (paths) =>
	paths.includes(PARSE_ERROR) || paths.includes(ROUND_TRIP_FAILED);

export default function DefinitionBuilder({
	active = false,
	canPublish = true,
	cancelURL = '',
	content = '',
	defaultLanguageId: titleLanguageId = '',
	displayNames,
	languageIds = [defaultLanguageId],
	name = '',
	portalDefaultLanguageId = '',
	portletNamespace = '',
	publishURL = '',
	readOnly = false,
	saveURL = '',
	sessionTimeout = 0,
	translations = {},
	version = '',
}) {
	// A new workflow ('') is not read-only; anything the diagram would change
	// on save opens read-only mode.

	const [unsupported, setUnsupported] = useState(() =>
		content ? findUnsupportedContent(content) : []
	);
	const [blockingError, setBlockingError] = useState({errorType: ''});
	const [definitionDescription, setDefinitionDescription] = useState('');
	const [definitionName, setDefinitionName] = useState('');
	const [
		definitionTitleTranslations,
		setDefinitionTitleTranslations,
	] = useState(translations);
	const [definitionVersion, setDefinitionVersion] = useState('');
	const [diagram, setDiagram] = useState({
		content:
			content && !diagramCannotLoad(unsupported) ? content : undefined,
		key: 0,
	});
	const [elements, setElements] = useState(content ? [] : defaultNodes);
	const [selectedLanguageId, setSelectedLanguageId] = useState('');
	const [showDefinitionInfo, setShowDefinitionInfo] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [sourceText, setSourceText] = useState(content);
	const [sourceView, setSourceView] = useState(() =>
		diagramCannotLoad(unsupported)
	);

	// The XML the diagram currently shows; unchanged source text leaves the
	// diagram (and its unsaved edits) alone.

	const diagramTextRef = useRef(diagram.content);

	useEffect(() => {
		if (readOnly || sessionTimeout <= 0) {
			return;
		}

		// "Remember me" users get no Liferay.Session, so the session would renew
		// silently while drawing and the post would fail on a stale p_auth.

		const interval = setInterval(() => {
			if (!Liferay.Session) {
				fetch(
					`${Liferay.ThemeDisplay.getPathMain()}/portal/extend_session`
				).catch(() => {});
			}
		}, (sessionTimeout * 1000) / 2);

		return () => clearInterval(interval);
	}, [readOnly, sessionTimeout]);

	const unsupportedMode = unsupported.length > 0;

	const serialize = () =>
		serializeDefinition(
			xmlNamespace,
			{
				description: definitionDescription,
				name: definitionName,
				version: definitionVersion || version,
			},
			elements.filter(isNode),
			elements.filter(isEdge)
		);

	const showSource = () => {
		// Read-only mode keeps the text verbatim; the diagram cannot hold it.

		if (!unsupportedMode) {
			const text = serialize();

			diagramTextRef.current = text;
			setSourceText(text);
		}

		setSourceView(true);
	};

	const showDiagram = () => {
		if (new DeserializeUtil(sourceText).getError()) {
			// One alert: parse errors join the read-only state.

			setBlockingError({errorType: ''});
			setUnsupported([PARSE_ERROR]);

			return;
		}

		const changed = sourceText !== diagramTextRef.current;
		const paths =
			changed || unsupportedMode
				? findUnsupportedContent(sourceText)
				: [];

		setUnsupported(paths);

		// Read-only mode hides the sidebar, which would otherwise reset it.

		if (paths.length) {
			setBlockingError({errorType: ''});
		}

		if (paths.includes(ROUND_TRIP_FAILED)) {
			return;
		}

		if (changed) {
			diagramTextRef.current = sourceText;

			setDiagram(({key}) => ({content: sourceText, key: key + 1}));
		}

		setSourceView(false);
	};

	// Publishing requires a title in the portal default language.

	const getTranslations = () => {
		const title = [
			definitionTitleTranslations[
				selectedLanguageId || defaultLanguageId
			],
			...Object.values(definitionTitleTranslations),
		].find((translation) => translation?.trim());

		if (
			!portalDefaultLanguageId ||
			!title ||
			definitionTitleTranslations[portalDefaultLanguageId]?.trim()
		) {
			return definitionTitleTranslations;
		}

		return {
			...definitionTitleTranslations,
			[portalDefaultLanguageId]: title,
		};
	};

	const submit = (action) => {
		// Before setSubmitting, so that a throw does not disable Save for good.

		const submittedContent =
			unsupportedMode || sourceView ? sourceText : serialize();

		// The page navigates away; a second click would post twice.

		setSubmitting(true);

		submitDefinition({
			content: submittedContent,
			name,
			portletNamespace,
			translations: getTranslations(),
			url: action === 'publish' ? publishURL : saveURL,
			version,
		});
	};

	const contextProps = {
		blockingError,
		definitionDescription,
		definitionName,
		definitionTitleTranslations,
		elements,
		selectedLanguageId,
		setBlockingError,
		setDefinitionDescription,
		setDefinitionName,
		setDefinitionTitleTranslations,
		setDefinitionVersion,
		setElements,
		setSelectedLanguageId,
		setShowDefinitionInfo,
		showDefinitionInfo,
		sourceView,
	};

	return (
		<ReactFlowProvider>
			<DefinitionBuilderContextProvider {...contextProps}>
				<div className="definition-builder-app">
					<UpperToolbar
						active={active}
						canPublish={canPublish}
						cancelURL={cancelURL}
						displayNames={displayNames}
						titleLanguageId={titleLanguageId}
						languageIds={languageIds}
						onSubmit={submit}
						onToggleView={sourceView ? showDiagram : showSource}
						readOnly={readOnly}
						submitting={submitting}
					/>

					{unsupportedMode && (
						<ClayAlert
							displayType="warning"
							title={Liferay.Language.get('read-only')}
						>
							{unsupported.includes(PARSE_ERROR) ? (
								Liferay.Language.get(
									'please-enter-valid-content'
								)
							) : unsupported.includes(ROUND_TRIP_FAILED) ? (
								Liferay.Language.get(
									'the-diagram-cannot-show-this-definition-edit-it-in-the-source-view'
								)
							) : (
								<>
									{Liferay.Language.get(
										'the-diagram-cannot-edit-these-elements-use-the-source-view'
									)}

									<ul className="mb-0">
										{unsupported.map((path) => (
											<li key={path}>{path}</li>
										))}
									</ul>
								</>
							)}
						</ClayAlert>
					)}

					{sourceView && (
						<SourceBuilder
							onChange={setSourceText}
							readOnly={readOnly}
							value={sourceText}
						/>
					)}

					{/* Hidden, not unmounted, so diagram edits survive the source view. */}

					<div
						className={classNames('h-100', {'d-none': sourceView})}
					>
						<DiagramBuilder
							content={diagram.content}
							key={diagram.key}
							readOnly={readOnly || unsupportedMode}
						/>
					</div>
				</div>
			</DefinitionBuilderContextProvider>
		</ReactFlowProvider>
	);
}

DefinitionBuilder.propTypes = {
	active: PropTypes.bool,
	canPublish: PropTypes.bool,
	cancelURL: PropTypes.string,
	content: PropTypes.string,
	defaultLanguageId: PropTypes.string,
	displayNames: PropTypes.arrayOf(PropTypes.string),
	languageIds: PropTypes.arrayOf(PropTypes.string),
	name: PropTypes.string,
	portalDefaultLanguageId: PropTypes.string,
	portletNamespace: PropTypes.string,
	publishURL: PropTypes.string,
	readOnly: PropTypes.bool,
	saveURL: PropTypes.string,
	sessionTimeout: PropTypes.number,
	translations: PropTypes.object,
	version: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
};
