/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

// Modelled on fragment-web's CodeMirrorEditor, which uses the same CodeMirror 5.

import 'codemirror/addon/display/autorefresh';

import 'codemirror/addon/edit/closebrackets';

import 'codemirror/addon/edit/closetag';

import 'codemirror/addon/edit/matchbrackets';

import 'codemirror/lib/codemirror.css';

import 'codemirror/mode/groovy/groovy';

import 'codemirror/mode/javascript/javascript';

import 'codemirror/mode/xml/xml';
import CodeMirror from 'codemirror';
import PropTypes from 'prop-types';
import React, {useEffect, useRef} from 'react';

const MODES = {
	groovy: 'text/x-groovy',
	javascript: 'text/javascript',
	xml: 'application/xml',
};

export default function CodeMirrorEditor({
	mode = 'xml',
	onChange = () => {},
	readOnly = false,
	value = '',
}) {
	const editorRef = useRef(null);
	const onChangeRef = useRef(onChange);
	const wrapperRef = useRef(null);

	onChangeRef.current = onChange;

	useEffect(() => {
		const codeMirror = CodeMirror(wrapperRef.current, {
			autoCloseBrackets: true,
			autoCloseTags: mode === 'xml',
			autoRefresh: true,
			indentWithTabs: true,
			inputStyle: 'contenteditable',
			lineNumbers: true,
			lineWrapping: true,
			matchBrackets: true,
			mode: MODES[mode],
			readOnly,
			tabSize: 2,
			value,
			viewportMargin: Infinity,
		});

		// setValue below also fires "change"; only user edits are reported.

		codeMirror.on('change', (cm, {origin}) => {
			if (origin !== 'setValue') {
				onChangeRef.current(cm.getValue());
			}
		});

		editorRef.current = codeMirror;

		const wrapper = wrapperRef.current;

		return () => {
			wrapper.innerHTML = '';
			editorRef.current = null;
		};

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [mode]);

	useEffect(() => {
		editorRef.current?.setOption('readOnly', readOnly);
	}, [readOnly]);

	useEffect(() => {
		const editor = editorRef.current;

		if (editor && editor.getValue() !== value) {
			editor.setValue(value);
		}
	}, [value]);

	return <div className="codemirror-editor-wrapper" ref={wrapperRef} />;
}

CodeMirrorEditor.propTypes = {
	mode: PropTypes.oneOf(['groovy', 'javascript', 'xml']),
	onChange: PropTypes.func,
	readOnly: PropTypes.bool,
	value: PropTypes.string,
};
