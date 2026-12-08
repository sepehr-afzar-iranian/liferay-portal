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

package com.liferay.layout.admin.web.internal.portlet.action;

import com.liferay.fragment.model.FragmentEntryLink;
import com.liferay.fragment.service.FragmentEntryLinkLocalService;
import com.liferay.layout.admin.constants.LayoutAdminPortletKeys;
import com.liferay.layout.admin.web.internal.util.AiTranslateLayoutItemsCollector;
import com.liferay.layout.admin.web.internal.util.LayoutAiTranslateHelper;
import com.liferay.layout.seo.model.LayoutSEOEntry;
import com.liferay.layout.seo.service.LayoutSEOEntryLocalService;
import com.liferay.portal.kernel.exception.PortalException;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.portlet.JSONPortletResponseUtil;
import com.liferay.portal.kernel.portlet.bridges.mvc.BaseMVCResourceCommand;
import com.liferay.portal.kernel.portlet.bridges.mvc.MVCResourceCommand;
import com.liferay.portal.kernel.service.LayoutLocalService;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.LocaleUtil;
import com.liferay.portal.kernel.util.ParamUtil;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.kernel.util.WebKeys;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import javax.portlet.PortletSession;
import javax.portlet.ResourceRequest;
import javax.portlet.ResourceResponse;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Yousef Ghadiri
 */
@Component(
	immediate = true,
	property = {
		"javax.portlet.name=" + LayoutAdminPortletKeys.GROUP_PAGES,
		"mvc.command.name=/layout_admin/ai_translate_apply"
	},
	service = MVCResourceCommand.class
)
public class AiTranslateApplyMVCResourceCommand extends BaseMVCResourceCommand {

	@Override
	protected void doServeResource(
			ResourceRequest resourceRequest, ResourceResponse resourceResponse)
		throws Exception {

		ThemeDisplay themeDisplay = (ThemeDisplay)resourceRequest.getAttribute(
			WebKeys.THEME_DISPLAY);

		JSONObject jsonObject = null;

		try {
			AiTranslateCollectMVCResourceCommand.checkCSRFToken(
				resourceRequest);

			jsonObject = _apply(resourceRequest, themeDisplay);
		}
		catch (Exception exception) {
			jsonObject = JSONUtil.put(
				"error",
				AiTranslateCollectMVCResourceCommand.getErrorMessage(
					exception, themeDisplay));
		}

		JSONPortletResponseUtil.writeJSON(
			resourceRequest, resourceResponse, jsonObject);
	}

	private JSONObject _apply(
			ResourceRequest resourceRequest, ThemeDisplay themeDisplay)
		throws Exception {

		long plid = ParamUtil.getLong(resourceRequest, "plid");
		String sourceLanguageId = ParamUtil.getString(
			resourceRequest, "sourceLanguageId");
		String targetLanguageId = ParamUtil.getString(
			resourceRequest, "targetLanguageId");

		Layout layout = _layoutLocalService.getLayout(plid);

		_aiTranslateLayoutItemsCollector.checkPermission(
			themeDisplay, layout, sourceLanguageId, targetLanguageId);

		PortletSession portletSession = resourceRequest.getPortletSession();

		String sessionKey = AiTranslateLayoutItemsCollector.getSessionKey(
			plid, targetLanguageId);

		@SuppressWarnings("unchecked")
		Set<String> issuedKeys = (Set<String>)portletSession.getAttribute(
			sessionKey);

		if (issuedKeys == null) {
			throw new PortalException(
				"this-translation-has-expired-please-translate-again");
		}

		portletSession.removeAttribute(sessionKey);

		JSONObject itemsJSONObject = JSONFactoryUtil.createJSONObject(
			ParamUtil.getString(resourceRequest, "items"));

		// Re-collect so only fields that are still missing right now are
		// written, whatever happened since the collect step

		Map<String, String> missingItems =
			_aiTranslateLayoutItemsCollector.collect(
				layout, sourceLanguageId, targetLanguageId);

		Map<String, String> appliedItems =
			LayoutAiTranslateHelper.filterAppliedItems(
				issuedKeys, missingItems, itemsJSONObject);

		int skipped = itemsJSONObject.length() - appliedItems.size();

		Map<String, String> settingsItems = new LinkedHashMap<>();
		Map<Long, Map<String, String>> fragmentItems = new HashMap<>();

		for (Map.Entry<String, String> appliedEntry :
				appliedItems.entrySet()) {

			String key = appliedEntry.getKey();
			String text = appliedEntry.getValue();

			String[] editableKey = LayoutAiTranslateHelper.parseEditableKey(
				key);

			if (editableKey == null) {
				settingsItems.put(key, text);

				continue;
			}

			Map<String, String> linkItems = fragmentItems.computeIfAbsent(
				Long.valueOf(editableKey[0]), id -> new LinkedHashMap<>());

			linkItems.put(editableKey[1], text);
		}

		// shortcut: the writes below are not one transaction, so a failure
		// part way leaves a partial translation; fill-missing makes a re-run
		// complete it. Wrap in TransactionInvokerUtil if that becomes a problem

		Locale targetLocale = LocaleUtil.fromLanguageId(targetLanguageId);

		List<Layout> layouts = new ArrayList<>();

		layouts.add(layout);

		Layout draftLayout = layout.fetchDraftLayout();

		if (draftLayout != null) {
			layouts.add(draftLayout);
		}

		if (!settingsItems.isEmpty()) {
			for (Layout curLayout : layouts) {
				_updateLayout(curLayout, settingsItems, targetLocale);
				_updateLayoutSEOEntry(curLayout, settingsItems, targetLocale);
			}
		}

		int translated = settingsItems.size();

		for (Map.Entry<Long, Map<String, String>> entry :
				fragmentItems.entrySet()) {

			FragmentEntryLink fragmentEntryLink =
				_fragmentEntryLinkLocalService.fetchFragmentEntryLink(
					entry.getKey());

			Map<String, String> linkItems = entry.getValue();

			if ((fragmentEntryLink == null) || (draftLayout == null) ||
				(fragmentEntryLink.getPlid() != draftLayout.getPlid())) {

				skipped += linkItems.size();

				continue;
			}

			JSONObject editableValuesJSONObject =
				JSONFactoryUtil.createJSONObject(
					fragmentEntryLink.getEditableValues());

			JSONObject processorValuesJSONObject =
				editableValuesJSONObject.getJSONObject(
					LayoutAiTranslateHelper.EDITABLE_PROCESSOR_KEY);

			if (processorValuesJSONObject == null) {
				processorValuesJSONObject = JSONFactoryUtil.createJSONObject();

				editableValuesJSONObject.put(
					LayoutAiTranslateHelper.EDITABLE_PROCESSOR_KEY,
					processorValuesJSONObject);
			}

			JSONObject defaultValuesJSONObject =
				_aiTranslateLayoutItemsCollector.getDefaultValuesJSONObject(
					fragmentEntryLink);

			for (Map.Entry<String, String> linkEntry : linkItems.entrySet()) {
				if (LayoutAiTranslateHelper.putEditableValue(
						processorValuesJSONObject, defaultValuesJSONObject,
						linkEntry.getKey(), targetLanguageId,
						linkEntry.getValue())) {

					translated++;
				}
				else {
					skipped++;
				}
			}

			_fragmentEntryLinkLocalService.updateFragmentEntryLink(
				fragmentEntryLink.getFragmentEntryLinkId(),
				editableValuesJSONObject.toString());
		}

		return JSONUtil.put(
			"skipped", skipped
		).put(
			"translated", translated
		);
	}

	private Map<Locale, String> _put(
		Map<Locale, String> map, Locale locale, String text) {

		if ((text != null) && Validator.isBlank(map.get(locale))) {
			map.put(locale, text);
		}

		return map;
	}

	private void _updateLayout(
		Layout layout, Map<String, String> settingsItems, Locale locale) {

		// Keep the layout's own default locale; the one-argument setters
		// would switch it to the site default

		Locale defaultLocale = LocaleUtil.fromLanguageId(
			layout.getDefaultLanguageId());

		layout.setNameMap(
			_put(layout.getNameMap(), locale, settingsItems.get("s:name")),
			defaultLocale);
		layout.setTitleMap(
			_put(layout.getTitleMap(), locale, settingsItems.get("s:title")),
			defaultLocale);
		layout.setDescriptionMap(
			_put(
				layout.getDescriptionMap(), locale,
				settingsItems.get("s:description")),
			defaultLocale);
		layout.setKeywordsMap(
			_put(
				layout.getKeywordsMap(), locale,
				settingsItems.get("s:keywords")),
			defaultLocale);

		_layoutLocalService.updateLayout(layout);
	}

	private void _updateLayoutSEOEntry(
		Layout layout, Map<String, String> settingsItems, Locale locale) {

		String openGraphTitle = settingsItems.get("seo:openGraphTitle");
		String openGraphDescription = settingsItems.get(
			"seo:openGraphDescription");

		if ((openGraphTitle == null) && (openGraphDescription == null)) {
			return;
		}

		LayoutSEOEntry layoutSEOEntry =
			_layoutSEOEntryLocalService.fetchLayoutSEOEntry(
				layout.getGroupId(), layout.isPrivateLayout(),
				layout.getLayoutId());

		if (layoutSEOEntry == null) {
			return;
		}

		Locale defaultLocale = LocaleUtil.fromLanguageId(
			layout.getDefaultLanguageId());

		layoutSEOEntry.setOpenGraphTitleMap(
			_put(
				layoutSEOEntry.getOpenGraphTitleMap(), locale, openGraphTitle),
			defaultLocale);
		layoutSEOEntry.setOpenGraphDescriptionMap(
			_put(
				layoutSEOEntry.getOpenGraphDescriptionMap(), locale,
				openGraphDescription),
			defaultLocale);

		_layoutSEOEntryLocalService.updateLayoutSEOEntry(layoutSEOEntry);
	}

	@Reference
	private AiTranslateLayoutItemsCollector _aiTranslateLayoutItemsCollector;

	@Reference
	private FragmentEntryLinkLocalService _fragmentEntryLinkLocalService;

	@Reference
	private LayoutLocalService _layoutLocalService;

	@Reference
	private LayoutSEOEntryLocalService _layoutSEOEntryLocalService;

}
