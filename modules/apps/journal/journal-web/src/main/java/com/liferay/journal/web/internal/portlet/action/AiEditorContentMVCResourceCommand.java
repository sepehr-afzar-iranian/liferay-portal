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

package com.liferay.journal.web.internal.portlet.action;

import com.liferay.journal.constants.JournalPortletKeys;
import com.liferay.journal.web.internal.util.AiAdminsReflectionUtil;
import com.liferay.journal.web.internal.util.JournalAiEditorUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.language.LanguageUtil;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.portlet.JSONPortletResponseUtil;
import com.liferay.portal.kernel.portlet.bridges.mvc.BaseMVCResourceCommand;
import com.liferay.portal.kernel.portlet.bridges.mvc.MVCResourceCommand;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.HtmlUtil;
import com.liferay.portal.kernel.util.ParamUtil;
import com.liferay.portal.kernel.util.Portal;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.util.PrefsPropsUtil;
import com.liferay.portal.util.PropsValues;

import javax.portlet.PortletPreferences;
import javax.portlet.ResourceRequest;
import javax.portlet.ResourceResponse;

import javax.servlet.http.HttpServletRequest;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * Encrypts editor content for an AI task; the browser relays the result to
 * the AI service.
 *
 * @author Yousef Ghadiri
 */
@Component(
	immediate = true,
	property = {
		"javax.portlet.name=" + JournalPortletKeys.JOURNAL,
		"mvc.command.name=/journal/ai_editor_content"
	},
	service = MVCResourceCommand.class
)
public class AiEditorContentMVCResourceCommand extends BaseMVCResourceCommand {

	@Override
	protected void doServeResource(
			ResourceRequest resourceRequest, ResourceResponse resourceResponse)
		throws Exception {

		HttpServletRequest httpServletRequest = _portal.getHttpServletRequest(
			resourceRequest);

		JSONObject jsonObject = null;

		try {
			jsonObject = _getTaskJSONObject(resourceRequest);
		}
		catch (Exception exception) {
			_log.error(exception, exception);

			jsonObject = JSONUtil.put(
				"error",
				LanguageUtil.get(
					httpServletRequest, "an-unexpected-error-occurred"));
		}

		JSONPortletResponseUtil.writeJSON(
			resourceRequest, resourceResponse, jsonObject);
	}

	private JSONObject _error(
		HttpServletRequest httpServletRequest, String key) {

		return JSONUtil.put("error", LanguageUtil.get(httpServletRequest, key));
	}

	private JSONObject _getTaskJSONObject(ResourceRequest resourceRequest)
		throws Exception {

		HttpServletRequest httpServletRequest = _portal.getHttpServletRequest(
			resourceRequest);

		ThemeDisplay themeDisplay = (ThemeDisplay)resourceRequest.getAttribute(
			WebKeys.THEME_DISPLAY);

		String taskType = ParamUtil.getString(resourceRequest, "taskType");

		if (!PropsValues.AI_FEATURES_ENABLED ||
			!AiAdminsReflectionUtil.hasPermission(
				themeDisplay.getUserId(), taskType)) {

			return _error(
				httpServletRequest, "you-do-not-have-the-required-permissions");
		}

		String htmlContent = ParamUtil.getString(
			resourceRequest, "htmlContent");

		if (Validator.isBlank(HtmlUtil.extractText(htmlContent))) {
			return _error(httpServletRequest, "ai-no-content");
		}

		PortletPreferences portletPreferences = PrefsPropsUtil.getPreferences(
			themeDisplay.getCompanyId());

		String encryptionKey = PrefsPropsUtil.getString(
			portletPreferences, "ai.admins.manager.encryption.key");
		String portalToken = PrefsPropsUtil.getString(
			portletPreferences, "ai.admins.manager.portal.token");
		String url = PrefsPropsUtil.getString(
			portletPreferences, "ai.admins.manager.url");

		if (Validator.isNull(encryptionKey) || Validator.isNull(portalToken) ||
			Validator.isNull(url)) {

			return _error(httpServletRequest, "ai-service-is-not-configured");
		}

		String adminAiToken =
			AiAdminsReflectionUtil.getAdminAiTokenByPortalUserId(
				themeDisplay.getUserId());

		if (Validator.isNull(adminAiToken)) {
			return _error(httpServletRequest, "ai-account-is-not-configured");
		}

		return JSONUtil.put(
			"edata",
			JournalAiEditorUtil.encryptData(
				encryptionKey, adminAiToken, taskType, htmlContent)
		).put(
			"portalToken", portalToken
		).put(
			"url", url + "/api/v1/tasks"
		);
	}

	private static final Log _log = LogFactoryUtil.getLog(
		AiEditorContentMVCResourceCommand.class);

	@Reference
	private Portal _portal;

}
