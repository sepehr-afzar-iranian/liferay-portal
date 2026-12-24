/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayIcon from '@clayui/icon';
import ClayLayout from '@clayui/layout';
import PropTypes from 'prop-types';
import React from 'react';

import CodeMirrorEditor from '../shared/components/CodeMirrorEditor';

// 7.3 port: the text is owned by DefinitionBuilder (`value`/`onChange`), which
// serializes the diagram into it and validates it when switching back, so
// nothing here re-serializes or rejects what the user typed or imported.

export default function SourceBuilder({onChange, readOnly = false, value}) {
	const loadFile = (event) => {
		const input = event.target;
		const [file] = input.files;

		if (!file) {
			return;
		}

		const reader = new FileReader();

		reader.onloadend = () => {
			if (reader.readyState === FileReader.DONE) {
				onChange(reader.result);
			}

			input.value = '';
		};

		reader.readAsText(file);
	};

	return (
		<>
			<nav className="source-toolbar tbar">
				<ClayLayout.ContainerFluid>
					<ul className="tbar-nav">
						<li className="tbar-item">
							<span>{Liferay.Language.get('source[code]')}</span>
						</li>

						{!readOnly && (
							<li className="tbar-item">
								<div className="import-file">
									<ClayIcon symbol="document-code" />

									<label className="mb-0" htmlFor="fileInput">
										<a>
											{Liferay.Language.get(
												'import-a-file'
											)}
										</a>
									</label>

									<input
										accept="application/xml,text/xml,.xml"
										id="fileInput"
										onChange={loadFile}
										type="file"
									/>
								</div>
							</li>
						)}
					</ul>
				</ClayLayout.ContainerFluid>
			</nav>

			<CodeMirrorEditor
				mode="xml"
				onChange={onChange}
				readOnly={readOnly}
				value={value}
			/>
		</>
	);
}

SourceBuilder.propTypes = {
	onChange: PropTypes.func.isRequired,
	readOnly: PropTypes.bool,
	value: PropTypes.string.isRequired,
};
