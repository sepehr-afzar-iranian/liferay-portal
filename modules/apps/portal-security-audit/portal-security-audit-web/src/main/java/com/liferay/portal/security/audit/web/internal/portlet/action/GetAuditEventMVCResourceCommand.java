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

package com.liferay.portal.security.audit.web.internal.portlet.action;

import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.json.JSONArray;
import com.liferay.portal.kernel.json.JSONException;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.portlet.JSONPortletResponseUtil;
import com.liferay.portal.kernel.portlet.bridges.mvc.BaseMVCResourceCommand;
import com.liferay.portal.kernel.portlet.bridges.mvc.MVCResourceCommand;
import com.liferay.portal.kernel.security.permission.ResourceActionsUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.FastDateFormatFactoryUtil;
import com.liferay.portal.kernel.util.ParamUtil;
import com.liferay.portal.kernel.util.Portal;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.security.audit.storage.model.AuditEvent;
import com.liferay.portal.security.audit.storage.service.AuditEventLocalService;
import com.liferay.portal.security.audit.web.internal.constants.AuditPortletKeys;

import java.text.Format;

import java.util.Date;
import java.util.Objects;

import javax.portlet.ResourceRequest;
import javax.portlet.ResourceResponse;

import javax.servlet.http.HttpServletRequest;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Liferay
 */
@Component(
	immediate = true,
	property = {
		"javax.portlet.name=" + AuditPortletKeys.AUDIT,
		"mvc.command.name=/audit/get_audit_event"
	},
	service = MVCResourceCommand.class
)
public class GetAuditEventMVCResourceCommand extends BaseMVCResourceCommand {

	@Override
	protected void doServeResource(
			ResourceRequest resourceRequest, ResourceResponse resourceResponse)
		throws Exception {

		ThemeDisplay themeDisplay = (ThemeDisplay)resourceRequest.getAttribute(
			WebKeys.THEME_DISPLAY);

		long auditEventId = ParamUtil.getLong(resourceRequest, "auditEventId");

		AuditEvent auditEvent = null;

		if (auditEventId > 0) {
			auditEvent = _auditEventLocalService.fetchAuditEvent(auditEventId);
		}

		if ((auditEvent == null) ||
			(auditEvent.getCompanyId() != themeDisplay.getCompanyId())) {

			JSONPortletResponseUtil.writeJSON(
				resourceRequest, resourceResponse,
				JSONUtil.put("error", "the-event-could-not-be-found"));

			return;
		}

		HttpServletRequest httpServletRequest = _portal.getHttpServletRequest(
			resourceRequest);

		Format dateFormatDateTime = FastDateFormatFactoryUtil.getDateTime(
			themeDisplay.getLocale(), themeDisplay.getTimeZone());

		String fullClassName = Validator.isNotNull(auditEvent.getClassName()) ?
			auditEvent.getClassName() : StringPool.BLANK;

		String shortClassName = Validator.isNotNull(fullClassName) ?
			fullClassName.substring(fullClassName.lastIndexOf('.') + 1) :
				StringPool.BLANK;

		String modelResourceLabel = StringPool.BLANK;

		if (Validator.isNotNull(fullClassName)) {
			modelResourceLabel = ResourceActionsUtil.getModelResource(
				httpServletRequest, fullClassName);
		}

		String eventTypeLabel = StringPool.BLANK;

		if (Validator.isNotNull(auditEvent.getEventType())) {
			eventTypeLabel = ResourceActionsUtil.getAction(
				httpServletRequest, auditEvent.getEventType());
		}

		Date createDate = auditEvent.getCreateDate();

		JSONArray attributesJSONArray = JSONFactoryUtil.createJSONArray();
		JSONArray extraEntriesJSONArray = JSONFactoryUtil.createJSONArray();
		String rawAdditionalInfo =
			Validator.isNotNull(auditEvent.getAdditionalInfo()) ?
				auditEvent.getAdditionalInfo() : StringPool.BLANK;

		if (Validator.isNotNull(rawAdditionalInfo) &&
			!Objects.equals("null", rawAdditionalInfo)) {

			try {
				JSONObject additionalInfoJSONObject =
					JSONFactoryUtil.createJSONObject(rawAdditionalInfo);

				for (String key : additionalInfoJSONObject.keySet()) {
					if (Objects.equals("attributes", key)) {
						JSONArray attrsJSONArray =
							additionalInfoJSONObject.getJSONArray("attributes");

						if (attrsJSONArray != null) {
							for (int i = 0; i < attrsJSONArray.length(); i++) {
								JSONObject attrJSONObject =
									attrsJSONArray.getJSONObject(i);

								if (attrJSONObject != null) {
									attributesJSONArray.put(
										JSONUtil.put(
											"name",
											attrJSONObject.getString("name")
										).put(
											"newValue",
											attrJSONObject.getString("newValue")
										).put(
											"oldValue",
											attrJSONObject.getString("oldValue")
										));
								}
							}
						}
					}
					else {
						extraEntriesJSONArray.put(
							JSONUtil.put(
								"key", key
							).put(
								"value", additionalInfoJSONObject.getString(key)
							));
					}
				}
			}
			catch (JSONException jsonException) {
				extraEntriesJSONArray.put(
					JSONUtil.put(
						"key", "raw"
					).put(
						"value", rawAdditionalInfo
					));
			}
		}

		JSONObject responseJSONObject = JSONUtil.put(
			"additionalInfo",
			JSONUtil.put(
				"attributes", attributesJSONArray
			).put(
				"entries", extraEntriesJSONArray
			).put(
				"raw", rawAdditionalInfo
			)
		).put(
			"auditEventId", auditEvent.getAuditEventId()
		).put(
			"className", fullClassName
		).put(
			"classPK",
			Validator.isNotNull(auditEvent.getClassPK()) ?
				auditEvent.getClassPK() : StringPool.BLANK
		).put(
			"clientHost",
			Validator.isNotNull(auditEvent.getClientHost()) ?
				auditEvent.getClientHost() : StringPool.BLANK
		).put(
			"clientIP",
			Validator.isNotNull(auditEvent.getClientIP()) ?
				auditEvent.getClientIP() : StringPool.BLANK
		).put(
			"createDate",
			(createDate != null) ? dateFormatDateTime.format(createDate) :
				StringPool.BLANK
		).put(
			"eventType",
			Validator.isNotNull(auditEvent.getEventType()) ?
				auditEvent.getEventType() : StringPool.BLANK
		).put(
			"eventTypeLabel", eventTypeLabel
		).put(
			"message",
			Validator.isNotNull(auditEvent.getMessage()) ?
				auditEvent.getMessage() : StringPool.BLANK
		).put(
			"modelResourceLabel", modelResourceLabel
		).put(
			"serverName",
			Validator.isNotNull(auditEvent.getServerName()) ?
				auditEvent.getServerName() : StringPool.BLANK
		).put(
			"serverPort", auditEvent.getServerPort()
		).put(
			"sessionID",
			Validator.isNotNull(auditEvent.getSessionID()) ?
				auditEvent.getSessionID() : StringPool.BLANK
		).put(
			"shortClassName", shortClassName
		).put(
			"userId", auditEvent.getUserId()
		).put(
			"userName",
			Validator.isNotNull(auditEvent.getUserName()) ?
				auditEvent.getUserName() : StringPool.BLANK
		);

		JSONPortletResponseUtil.writeJSON(
			resourceRequest, resourceResponse, responseJSONObject);
	}

	@Reference
	private AuditEventLocalService _auditEventLocalService;

	@Reference
	private Portal _portal;

}