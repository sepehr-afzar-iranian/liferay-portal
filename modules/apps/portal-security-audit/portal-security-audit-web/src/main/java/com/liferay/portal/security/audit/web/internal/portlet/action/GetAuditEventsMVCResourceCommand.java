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

import com.liferay.petra.string.StringBundler;
import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.json.JSONArray;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.portlet.JSONPortletResponseUtil;
import com.liferay.portal.kernel.portlet.bridges.mvc.BaseMVCResourceCommand;
import com.liferay.portal.kernel.portlet.bridges.mvc.MVCResourceCommand;
import com.liferay.portal.kernel.search.BaseModelSearchResult;
import com.liferay.portal.kernel.search.Field;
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
import com.liferay.portal.security.audit.web.internal.portlet.AuditField;
import com.liferay.portal.security.audit.web.internal.search.AuditFacetHelper;

import java.text.Format;
import java.text.ParseException;
import java.text.SimpleDateFormat;

import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Objects;
import java.util.TimeZone;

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
		"mvc.command.name=/audit/get_audit_events"
	},
	service = MVCResourceCommand.class
)
public class GetAuditEventsMVCResourceCommand extends BaseMVCResourceCommand {

	@Override
	protected void doServeResource(
			ResourceRequest resourceRequest, ResourceResponse resourceResponse)
		throws Exception {

		ThemeDisplay themeDisplay = (ThemeDisplay)resourceRequest.getAttribute(
			WebKeys.THEME_DISPLAY);

		long companyId = themeDisplay.getCompanyId();

		String keywords = ParamUtil.getString(resourceRequest, "keywords");
		String eventType = ParamUtil.getString(resourceRequest, "eventType");
		String className = ParamUtil.getString(resourceRequest, "className");
		String classPK = ParamUtil.getString(resourceRequest, "classPK");
		String userId = ParamUtil.getString(resourceRequest, "userId");
		String userName = ParamUtil.getString(resourceRequest, "userName");
		String clientIP = ParamUtil.getString(resourceRequest, "clientIP");
		String clientHost = ParamUtil.getString(resourceRequest, "clientHost");
		String serverName = ParamUtil.getString(resourceRequest, "serverName");
		String serverPort = ParamUtil.getString(resourceRequest, "serverPort");
		String sessionID = ParamUtil.getString(resourceRequest, "sessionID");
		String startDateString = ParamUtil.getString(
			resourceRequest, "startDate");
		String endDateString = ParamUtil.getString(resourceRequest, "endDate");

		String orderByCol = ParamUtil.getString(
			resourceRequest, "orderByCol", Field.CREATE_DATE);
		String orderByType = ParamUtil.getString(
			resourceRequest, "orderByType", "desc");

		int page = Math.max(
			1, ParamUtil.getInteger(resourceRequest, "page", 1));

		int delta = ParamUtil.getInteger(resourceRequest, "delta", 20);

		delta = Math.max(5, Math.min(delta, 100));

		int start = (page - 1) * delta;

		LinkedHashMap<String, Object> params = new LinkedHashMap<>();

		if (Validator.isNotNull(eventType)) {
			params.put(AuditField.EVENT_TYPE, eventType);
		}

		if (Validator.isNotNull(className)) {
			params.put(AuditField.CLASS_NAME, className);
		}

		if (Validator.isNotNull(classPK)) {
			params.put(AuditField.CLASS_PK, classPK);
		}

		if (Validator.isNotNull(userId)) {
			params.put(AuditField.USER_ID, userId);
		}

		if (Validator.isNotNull(userName)) {
			params.put(AuditField.USER_NAME, userName);
		}

		if (Validator.isNotNull(clientIP)) {
			params.put(AuditField.CLIENT_IP, clientIP);
		}

		if (Validator.isNotNull(clientHost)) {
			params.put(AuditField.CLIENT_HOST, clientHost);
		}

		if (Validator.isNotNull(serverName)) {
			params.put(AuditField.SERVER_NAME, serverName);
		}

		if (Validator.isNotNull(serverPort)) {
			params.put(AuditField.SERVER_PORT, serverPort);
		}

		if (Validator.isNotNull(sessionID)) {
			params.put(AuditField.SESSION_ID, sessionID);
		}

		Date startDate = _parseDate(
			startDateString, themeDisplay.getTimeZone(), false);

		if (startDate != null) {
			params.put(AuditField.START_DATE, startDate);
		}

		Date endDate = _parseDate(
			endDateString, themeDisplay.getTimeZone(), true);

		if (endDate != null) {
			params.put(AuditField.END_DATE, endDate);
		}

		boolean reverse = !"asc".equalsIgnoreCase(orderByType);

		BaseModelSearchResult<AuditEvent> searchResult =
			_auditEventLocalService.search(
				companyId, keywords, params, start, delta, orderByCol, reverse);

		HttpServletRequest httpServletRequest = _portal.getHttpServletRequest(
			resourceRequest);

		Format dateFormatDateTime = FastDateFormatFactoryUtil.getDateTime(
			themeDisplay.getLocale(), themeDisplay.getTimeZone());

		JSONArray itemsJSONArray = JSONFactoryUtil.createJSONArray();

		for (AuditEvent auditEvent : searchResult.getBaseModels()) {
			if (auditEvent == null) {
				continue;
			}

			String fullClassName =
				Validator.isNotNull(auditEvent.getClassName()) ?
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

			String additionalInfo = auditEvent.getAdditionalInfo();

			itemsJSONArray.put(
				JSONUtil.put(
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
					(createDate != null) ?
						dateFormatDateTime.format(createDate) : StringPool.BLANK
				).put(
					"createDateEpoch",
					(createDate != null) ? createDate.getTime() : 0L
				).put(
					"eventType",
					Validator.isNotNull(auditEvent.getEventType()) ?
						auditEvent.getEventType() : StringPool.BLANK
				).put(
					"eventTypeLabel", eventTypeLabel
				).put(
					"hasAdditionalInfo",
					Validator.isNotNull(additionalInfo) &&
					!Objects.equals("null", additionalInfo) &&
					!Objects.equals("{}", additionalInfo.trim())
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
				));
		}

		boolean includeFacets = ParamUtil.getBoolean(
			resourceRequest, "includeFacets");

		JSONObject responseJSONObject = JSONUtil.put(
			"delta", delta
		).put(
			"items", itemsJSONArray
		).put(
			"page", page
		).put(
			"totalCount", searchResult.getLength()
		);

		if (includeFacets) {
			responseJSONObject.put(
				"facets", _auditFacetHelper.getFacetsJSONObject(companyId));
		}

		JSONPortletResponseUtil.writeJSON(
			resourceRequest, resourceResponse, responseJSONObject);
	}

	private Date _parseDate(
		String dateString, TimeZone timeZone, boolean endOfMinute) {

		if (Validator.isBlank(dateString)) {
			return null;
		}

		String trimmed = dateString.trim();

		String[] patterns = {
			"yyyy-MM-dd'T'HH:mm:ss", "yyyy-MM-dd'T'HH:mm", "yyyy-MM-dd"
		};

		for (String pattern : patterns) {
			try {
				SimpleDateFormat simpleDateFormat = new SimpleDateFormat(
					pattern);

				simpleDateFormat.setLenient(false);

				if (timeZone != null) {
					simpleDateFormat.setTimeZone(timeZone);
				}

				Date date = simpleDateFormat.parse(trimmed);

				if (endOfMinute && pattern.equals("yyyy-MM-dd'T'HH:mm")) {
					return new Date(date.getTime() + 59999L);
				}

				if (endOfMinute && pattern.equals("yyyy-MM-dd")) {
					return new Date(date.getTime() + 86399999L);
				}

				return date;
			}
			catch (ParseException parseException) {
				if (_log.isDebugEnabled()) {
					_log.debug(
						StringBundler.concat(
							"Date ", trimmed, " did not match pattern ",
							pattern),
						parseException);
				}
			}
		}

		return null;
	}

	private static final Log _log = LogFactoryUtil.getLog(
		GetAuditEventsMVCResourceCommand.class);

	@Reference
	private AuditEventLocalService _auditEventLocalService;

	@Reference
	private AuditFacetHelper _auditFacetHelper;

	@Reference
	private Portal _portal;

}