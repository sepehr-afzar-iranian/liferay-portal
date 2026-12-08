/**
 * Copyright (c) 2000-present Liferay, Inc. All rights reserved.
 *
 * This library is free software; you can redistribute it and/or modify it under
 * the terms of the GNU Lesser General Public License as published by the Free
 * Software Foundation; either version 2.1 of the License, or (at your option)
 * any later version.
 *
 * This library is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU Lesser General Public License for more
 * details.
 */

package com.liferay.layout.admin.web.internal.util;

import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.util.StringUtil;
import com.liferay.portal.kernel.util.Validator;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;

/**
 * Pure logic for AI page translation: which editables and settings are
 * missing in the target language, and how translations are written back.
 *
 * @author Yousef Ghadiri
 */
public class LayoutAiTranslateHelper {

	public static final String EDITABLE_PROCESSOR_KEY =
		"com.liferay.fragment.entry.processor.editable." +
			"EditableFragmentEntryProcessor";

	public static Map<String, String> collectEditableItems(
		long fragmentEntryLinkId, String html,
		JSONObject processorValuesJSONObject,
		JSONObject defaultValuesJSONObject, String sourceLanguageId,
		String targetLanguageId) {

		Map<String, String> items = new LinkedHashMap<>();

		for (Map.Entry<String, String> entry :
				getEditableTypes(html).entrySet()) {

			if (!_TRANSLATABLE_TYPES.contains(entry.getValue())) {
				continue;
			}

			String editableId = entry.getKey();

			JSONObject storedJSONObject = null;

			if (processorValuesJSONObject != null) {
				storedJSONObject = processorValuesJSONObject.getJSONObject(
					editableId);
			}

			if (storedJSONObject != null) {
				if (storedJSONObject.has("collectionFieldId") ||
					storedJSONObject.has("fieldId") ||
					storedJSONObject.has("mappedField") ||
					Validator.isNotNull(
						storedJSONObject.getString(targetLanguageId))) {

					continue;
				}
			}

			String sourceText = _getSourceText(
				storedJSONObject, defaultValuesJSONObject, editableId,
				sourceLanguageId);

			if (Validator.isBlank(sourceText)) {
				continue;
			}

			items.put(
				"f:" + fragmentEntryLinkId + ":" + editableId, sourceText);
		}

		return items;
	}

	public static void collectLocalizedItem(
		Map<String, String> items, String key, Map<Locale, String> map,
		Locale sourceLocale, Locale targetLocale) {

		String sourceText = map.get(sourceLocale);

		if (Validator.isBlank(sourceText) ||
			!Validator.isBlank(map.get(targetLocale))) {

			return;
		}

		items.put(key, sourceText);
	}

	public static Map<String, String> getEditableTypes(String html) {
		Map<String, String> types = new LinkedHashMap<>();

		Document document = Jsoup.parseBodyFragment(html);

		for (Element element :
				document.select("lfr-editable,*[data-lfr-editable-id]")) {

			if (StringUtil.equalsIgnoreCase(
					element.tagName(), "lfr-editable")) {

				types.put(element.attr("id"), element.attr("type"));
			}
			else {
				types.put(
					element.attr("data-lfr-editable-id"),
					element.attr("data-lfr-editable-type"));
			}
		}

		return types;
	}

	public static String[] parseEditableKey(String key) {
		if (!key.startsWith("f:")) {
			return null;
		}

		int index = key.indexOf(':', 2);

		if (index < 0) {
			return null;
		}

		return new String[] {key.substring(2, index), key.substring(index + 1)};
	}

	public static boolean putEditableValue(
		JSONObject processorValuesJSONObject,
		JSONObject defaultValuesJSONObject, String editableId,
		String targetLanguageId, String text) {

		JSONObject storedJSONObject = processorValuesJSONObject.getJSONObject(
			editableId);

		if (storedJSONObject == null) {
			storedJSONObject = JSONFactoryUtil.createJSONObject();

			JSONObject defaultJSONObject =
				defaultValuesJSONObject.getJSONObject(editableId);

			if (defaultJSONObject != null) {
				if (defaultJSONObject.has("config")) {
					storedJSONObject.put(
						"config", defaultJSONObject.getJSONObject("config"));
				}

				storedJSONObject.put(
					"defaultValue",
					defaultJSONObject.getString("defaultValue"));
			}

			processorValuesJSONObject.put(editableId, storedJSONObject);
		}
		else if (Validator.isNotNull(
					storedJSONObject.getString(targetLanguageId))) {

			return false;
		}

		storedJSONObject.put(targetLanguageId, text);

		return true;
	}

	public static boolean sameTagSkeleton(String source, String translated) {
		return _getTags(
			source
		).equals(
			_getTags(translated)
		);
	}

	private static String _getSourceText(
		JSONObject storedJSONObject, JSONObject defaultValuesJSONObject,
		String editableId, String sourceLanguageId) {

		if (storedJSONObject != null) {
			String sourceText = storedJSONObject.getString(sourceLanguageId);

			if (Validator.isNotNull(sourceText)) {
				return sourceText;
			}

			sourceText = storedJSONObject.getString("defaultValue");

			if (Validator.isNotNull(sourceText)) {
				return sourceText;
			}
		}

		if (defaultValuesJSONObject == null) {
			return null;
		}

		JSONObject defaultJSONObject = defaultValuesJSONObject.getJSONObject(
			editableId);

		if (defaultJSONObject == null) {
			return null;
		}

		return defaultJSONObject.getString("defaultValue");
	}

	private static List<String> _getTags(String html) {
		List<String> tags = new ArrayList<>();

		Matcher matcher = _tagPattern.matcher(html);

		while (matcher.find()) {
			tags.add(matcher.group(1) + StringUtil.toLowerCase(matcher.group(2)));
		}

		return tags;
	}

	private static final List<String> _TRANSLATABLE_TYPES = Arrays.asList(
		"link", "rich-text", "text");

	private static final Pattern _tagPattern = Pattern.compile(
		"<(/?)([a-zA-Z][a-zA-Z0-9-]*)");

}
