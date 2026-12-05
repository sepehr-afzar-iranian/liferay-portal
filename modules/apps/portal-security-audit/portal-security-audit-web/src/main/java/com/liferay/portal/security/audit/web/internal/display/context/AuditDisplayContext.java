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

package com.liferay.portal.security.audit.web.internal.display.context;

import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.HashMapBuilder;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.security.audit.web.internal.search.AuditFacetHelper;

import java.util.Map;
import java.util.TimeZone;

import javax.portlet.RenderRequest;
import javax.portlet.RenderResponse;
import javax.portlet.ResourceURL;

/**
 * @author Liferay
 */
public class AuditDisplayContext {

	public AuditDisplayContext(
		AuditFacetHelper auditFacetHelper, RenderRequest renderRequest,
		RenderResponse renderResponse) {

		_auditFacetHelper = auditFacetHelper;
		_renderRequest = renderRequest;
		_renderResponse = renderResponse;
	}

	public Map<String, Object> getReactData() {
		ThemeDisplay themeDisplay = (ThemeDisplay)_renderRequest.getAttribute(
			WebKeys.THEME_DISPLAY);

		ResourceURL getAuditEventsURL = _renderResponse.createResourceURL();

		getAuditEventsURL.setResourceID("/audit/get_audit_events");

		ResourceURL getAuditEventURL = _renderResponse.createResourceURL();

		getAuditEventURL.setResourceID("/audit/get_audit_event");

		TimeZone timeZone = themeDisplay.getTimeZone();

		return HashMapBuilder.<String, Object>put(
			"getAuditEventsURL", getAuditEventsURL.toString()
		).put(
			"getAuditEventURL", getAuditEventURL.toString()
		).put(
			"initialFacets",
			_auditFacetHelper.getFacetsMap(themeDisplay.getCompanyId())
		).put(
			"namespace", _renderResponse.getNamespace()
		).put(
			"spritemap", themeDisplay.getPathThemeImages() + "/clay/icons.svg"
		).put(
			"timeZoneId", timeZone.getID()
		).build();
	}

	private final AuditFacetHelper _auditFacetHelper;
	private final RenderRequest _renderRequest;
	private final RenderResponse _renderResponse;

}