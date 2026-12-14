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

import com.liferay.layout.admin.constants.LayoutAdminPortletKeys;
import com.liferay.layout.admin.web.internal.util.AiAdminsReflectionUtil;
import com.liferay.layout.admin.web.internal.util.AiTaskEncryptorUtil;
import com.liferay.layout.admin.web.internal.util.AiTranslateLayoutItemsCollector;
import com.liferay.portal.kernel.exception.PortalException;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.language.LanguageUtil;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.portlet.JSONPortletResponseUtil;
import com.liferay.portal.kernel.portlet.bridges.mvc.BaseMVCResourceCommand;
import com.liferay.portal.kernel.portlet.bridges.mvc.MVCResourceCommand;
import com.liferay.portal.kernel.security.auth.AuthTokenUtil;
import com.liferay.portal.kernel.security.auth.PrincipalException;
import com.liferay.portal.kernel.service.LayoutLocalService;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.ParamUtil;
import com.liferay.portal.kernel.util.PortalUtil;
import com.liferay.portal.kernel.util.PrefsPropsUtil;
import com.liferay.portal.kernel.util.ResourceBundleUtil;
import com.liferay.portal.kernel.util.WebKeys;

import java.util.HashSet;
import java.util.Map;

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
		"mvc.command.name=/layout_admin/ai_translate_collect"
	},
	service = MVCResourceCommand.class
)
public class AiTranslateCollectMVCResourceCommand
	extends BaseMVCResourceCommand {

	protected static void checkCSRFToken(ResourceRequest resourceRequest)
		throws PortalException {

		AuthTokenUtil.checkCSRFToken(
			PortalUtil.getHttpServletRequest(resourceRequest),
			AiTranslateCollectMVCResourceCommand.class.getName());
	}

	// Resource requests skip the portlet container's p_auth check, and both
	// commands change state (session and page), so check the token here

	protected static String getErrorMessage(
		Exception exception, ThemeDisplay themeDisplay) {

		if (exception instanceof PrincipalException) {
			return LanguageUtil.get(
				themeDisplay.getLocale(),
				"you-do-not-have-the-required-permissions");
		}

		// Plain PortalExceptions are thrown by this feature with a language key

		if (exception.getClass() == PortalException.class) {
			return LanguageUtil.get(
				ResourceBundleUtil.getBundle(
					"content.Language", themeDisplay.getLocale(),
					AiTranslateCollectMVCResourceCommand.class),
				exception.getMessage());
		}

		_log.error(exception, exception);

		return LanguageUtil.get(
			themeDisplay.getLocale(), "an-unexpected-error-occurred");
	}

	@Override
	protected void doServeResource(
			ResourceRequest resourceRequest, ResourceResponse resourceResponse)
		throws Exception {

		ThemeDisplay themeDisplay = (ThemeDisplay)resourceRequest.getAttribute(
			WebKeys.THEME_DISPLAY);

		JSONObject jsonObject = null;

		try {
			checkCSRFToken(resourceRequest);

			jsonObject = _collect(resourceRequest, themeDisplay);
		}
		catch (Exception exception) {
			jsonObject = JSONUtil.put(
				"error", getErrorMessage(exception, themeDisplay));
		}

		JSONPortletResponseUtil.writeJSON(
			resourceRequest, resourceResponse, jsonObject);
	}

	private JSONObject _collect(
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

		Map<String, String> items = _aiTranslateLayoutItemsCollector.collect(
			layout, sourceLanguageId, targetLanguageId);

		if (items.isEmpty()) {
			return JSONUtil.put("empty", true);
		}

		JSONObject itemsJSONObject = JSONFactoryUtil.createJSONObject();

		JSONObject settingsJSONObject = JSONFactoryUtil.createJSONObject();

		int fragmentCount = 0;

		for (Map.Entry<String, String> entry : items.entrySet()) {
			String key = entry.getKey();

			itemsJSONObject.put(key, entry.getValue());

			if (key.startsWith("f:")) {
				fragmentCount++;
			}
			else {
				settingsJSONObject.put(key, entry.getValue());
			}
		}

		long companyId = themeDisplay.getCompanyId();

		String edata = AiTaskEncryptorUtil.encryptData(
			PrefsPropsUtil.getString(
				companyId, "ai.admins.manager.encryption.key"),
			AiAdminsReflectionUtil.getAdminAiTokenByPortalUserId(
				themeDisplay.getUserId()),
			AiTranslateLayoutItemsCollector.TASK,
			JSONUtil.put(
				"items", itemsJSONObject
			).put(
				"sourceLanguage", sourceLanguageId
			).put(
				"targetLanguage", targetLanguageId
			).toString());

		PortletSession portletSession = resourceRequest.getPortletSession();

		portletSession.setAttribute(
			AiTranslateLayoutItemsCollector.getSessionKey(
				plid, targetLanguageId),
			new HashSet<>(items.keySet()));

		return JSONUtil.put(
			"edata", edata
		).put(
			"fragmentCount", fragmentCount
		).put(
			"portalToken",
			PrefsPropsUtil.getString(
				companyId, "ai.admins.manager.portal.token")
		).put(
			"settings", settingsJSONObject
		).put(
			"url",
			PrefsPropsUtil.getString(companyId, "ai.admins.manager.url") +
				"/api/v1/tasks"
		);
	}

	private static final Log _log = LogFactoryUtil.getLog(
		AiTranslateCollectMVCResourceCommand.class);

	@Reference
	private AiTranslateLayoutItemsCollector _aiTranslateLayoutItemsCollector;

	@Reference
	private LayoutLocalService _layoutLocalService;

}