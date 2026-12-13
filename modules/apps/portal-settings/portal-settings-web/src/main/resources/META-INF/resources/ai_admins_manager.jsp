<%--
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
--%>

<%@ include file="/init.jsp" %>

<aui:fieldset>
	<%-- Required hidden input so Liferay knows to update the settings --%>
	<aui:input name="<%= Constants.CMD %>" type="hidden" value="<%= Constants.UPDATE %>" />

	<p class="text-muted">
		<liferay-ui:message key="ai-admins-manager-configuration-description" />
	</p>

	<%-- String One --%>
	<aui:input label="Url" name='<%= "settings--ai.admins.manager.url--" %>' type="text" value='<%= PrefsPropsUtil.getString(company.getCompanyId(), "ai.admins.manager.url") %>' />

	<%-- String Two --%>
	<aui:input label="Portal Token" name='<%= "settings--ai.admins.manager.portal.token--" %>' type="text" value='<%= PrefsPropsUtil.getString(company.getCompanyId(), "ai.admins.manager.portal.token") %>' />

	<%-- String Three --%>
	<aui:input label="Encryption Key" name='<%= "settings--ai.admins.manager.encryption.key--" %>' type="text" value='<%= PrefsPropsUtil.getString(company.getCompanyId(), "ai.admins.manager.encryption.key") %>' />
</aui:fieldset>