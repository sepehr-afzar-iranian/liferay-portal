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

import com.liferay.fragment.model.FragmentEntryLink;
import com.liferay.fragment.processor.FragmentEntryProcessorRegistry;
import com.liferay.fragment.service.FragmentEntryLinkLocalService;
import com.liferay.layout.seo.model.LayoutSEOEntry;
import com.liferay.layout.seo.service.LayoutSEOEntryLocalService;
import com.liferay.portal.kernel.exception.PortalException;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.language.LanguageUtil;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.security.auth.PrincipalException;
import com.liferay.portal.kernel.security.permission.ActionKeys;
import com.liferay.portal.kernel.service.permission.LayoutPermissionUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.GetterUtil;
import com.liferay.portal.kernel.util.LocaleUtil;
import com.liferay.portal.kernel.util.PropsUtil;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * Finds the page fields that are still missing in the target language. Shared
 * by the collect and apply resource commands so both see the same fields.
 *
 * @author Yousef Ghadiri
 */
@Component(service = AiTranslateLayoutItemsCollector.class)
public class AiTranslateLayoutItemsCollector {

	public static final String TASK = "layout.translate";

	public static String getSessionKey(long plid, String targetLanguageId) {
		return "aiTranslate:" + plid + ":" + targetLanguageId;
	}

	public static boolean isEnabled(long userId) {
		// Literal key: the deployed portal-kernel may predate
		// PropsKeys.AI_FEATURES_ENABLED

		if (!GetterUtil.getBoolean(PropsUtil.get("ai.features.enabled"))) {

			return false;
		}

		return AiAdminsReflectionUtil.hasPermission(userId, TASK);
	}

	public void checkPermission(
			ThemeDisplay themeDisplay, Layout layout, String sourceLanguageId,
			String targetLanguageId)
		throws PortalException {

		if (!isEnabled(themeDisplay.getUserId()) ||
			!LayoutPermissionUtil.contains(
				themeDisplay.getPermissionChecker(), layout,
				ActionKeys.UPDATE)) {

			throw new PrincipalException();
		}

		Set<Locale> locales = LanguageUtil.getAvailableLocales(
			layout.getGroupId());

		if (sourceLanguageId.equals(targetLanguageId) ||
			!locales.contains(LocaleUtil.fromLanguageId(sourceLanguageId)) ||
			!locales.contains(LocaleUtil.fromLanguageId(targetLanguageId))) {

			throw new PortalException(
				"select-two-different-languages-available-in-this-site");
		}
	}

	public Map<String, String> collect(
			Layout layout, String sourceLanguageId, String targetLanguageId)
		throws Exception {

		Map<String, String> items = new LinkedHashMap<>();

		Locale sourceLocale = LocaleUtil.fromLanguageId(sourceLanguageId);
		Locale targetLocale = LocaleUtil.fromLanguageId(targetLanguageId);

		LayoutAiTranslateHelper.collectLocalizedItem(
			items, "s:name", layout.getNameMap(), sourceLocale, targetLocale);
		LayoutAiTranslateHelper.collectLocalizedItem(
			items, "s:title", layout.getTitleMap(), sourceLocale,
			targetLocale);
		LayoutAiTranslateHelper.collectLocalizedItem(
			items, "s:description", layout.getDescriptionMap(), sourceLocale,
			targetLocale);
		LayoutAiTranslateHelper.collectLocalizedItem(
			items, "s:keywords", layout.getKeywordsMap(), sourceLocale,
			targetLocale);

		LayoutSEOEntry layoutSEOEntry =
			_layoutSEOEntryLocalService.fetchLayoutSEOEntry(
				layout.getGroupId(), layout.isPrivateLayout(),
				layout.getLayoutId());

		if (layoutSEOEntry != null) {
			if (layoutSEOEntry.getOpenGraphTitleEnabled()) {
				LayoutAiTranslateHelper.collectLocalizedItem(
					items, "seo:openGraphTitle",
					layoutSEOEntry.getOpenGraphTitleMap(), sourceLocale,
					targetLocale);
			}

			if (layoutSEOEntry.getOpenGraphDescriptionEnabled()) {
				LayoutAiTranslateHelper.collectLocalizedItem(
					items, "seo:openGraphDescription",
					layoutSEOEntry.getOpenGraphDescriptionMap(), sourceLocale,
					targetLocale);
			}
		}

		Layout draftLayout = layout.fetchDraftLayout();

		if (draftLayout == null) {
			return items;
		}

		// shortcut: links of fragments removed from the page are translated
		// too; filter them via the page structure if the wasted tokens matter

		for (FragmentEntryLink fragmentEntryLink :
				_fragmentEntryLinkLocalService.getFragmentEntryLinksByPlid(
					draftLayout.getGroupId(), draftLayout.getPlid())) {

			items.putAll(
				LayoutAiTranslateHelper.collectEditableItems(
					fragmentEntryLink.getFragmentEntryLinkId(),
					fragmentEntryLink.getHtml(),
					getProcessorValuesJSONObject(fragmentEntryLink),
					getDefaultValuesJSONObject(fragmentEntryLink),
					sourceLanguageId, targetLanguageId));
		}

		return items;
	}

	public JSONObject getDefaultValuesJSONObject(
		FragmentEntryLink fragmentEntryLink) {

		JSONObject jsonObject =
			_fragmentEntryProcessorRegistry.getDefaultEditableValuesJSONObject(
				fragmentEntryLink.getHtml(),
				fragmentEntryLink.getConfiguration());

		JSONObject defaultValuesJSONObject = jsonObject.getJSONObject(
			LayoutAiTranslateHelper.EDITABLE_PROCESSOR_KEY);

		if (defaultValuesJSONObject == null) {
			return JSONFactoryUtil.createJSONObject();
		}

		return defaultValuesJSONObject;
	}

	public JSONObject getProcessorValuesJSONObject(
			FragmentEntryLink fragmentEntryLink)
		throws Exception {

		JSONObject editableValuesJSONObject =
			JSONFactoryUtil.createJSONObject(
				fragmentEntryLink.getEditableValues());

		return editableValuesJSONObject.getJSONObject(
			LayoutAiTranslateHelper.EDITABLE_PROCESSOR_KEY);
	}

	@Reference
	private FragmentEntryLinkLocalService _fragmentEntryLinkLocalService;

	@Reference
	private FragmentEntryProcessorRegistry _fragmentEntryProcessorRegistry;

	@Reference
	private LayoutSEOEntryLocalService _layoutSEOEntryLocalService;

}
