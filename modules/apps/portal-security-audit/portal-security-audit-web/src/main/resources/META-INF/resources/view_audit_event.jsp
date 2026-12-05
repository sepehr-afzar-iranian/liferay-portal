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

<%
String referer = (String)request.getAttribute(WebKeys.REFERER);

long auditEventId = ParamUtil.getLong(request, "auditEventId");

AuditEvent auditEvent = null;

String eventTypeAction = StringPool.BLANK;

if (auditEventId > 0) {
	auditEvent = AuditEventLocalServiceUtil.fetchAuditEvent(auditEventId);

	if ((auditEvent != null) && (auditEvent.getCompanyId() != themeDisplay.getCompanyId())) {
		auditEvent = null;
	}

	if (auditEvent != null) {
		eventTypeAction = ResourceActionsUtil.getAction(request, auditEvent.getEventType());
	}
}
%>

<clay:container-fluid
	cssClass="widget-mode-detail-header"
>
	<liferay-ui:header
		backURL='<%= Validator.isNotNull(referer) ? referer : "javascript:history.go(-1);" %>'
		escapeXml="<%= true %>"
		localizeTitle="<%= auditEvent == null %>"
		title='<%= (auditEvent == null) ? "audit-event" : auditEvent.getEventType() + " (" + eventTypeAction + ")" %>'
	/>

	<c:choose>
		<c:when test="<%= auditEvent == null %>">
			<div class="alert alert-danger">
				<liferay-ui:message key="the-event-could-not-be-found" />
			</div>
		</c:when>
		<c:otherwise>
			<clay:sheet-section>
				<div class="table-responsive">
					<table class="table table-autofit">
						<thead>
							<tr>
								<th class="table-cell-expand table-title">
									<liferay-ui:message key="title" />
								</th>
								<th>
									<liferay-ui:message key="value" />
								</th>
							</tr>
						</thead>

						<tbody>
							<tr>
								<td><liferay-ui:message key="event-id" /></td>
								<td><%= auditEvent.getAuditEventId() %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="message" /></td>
								<td><%= Validator.isNotNull(auditEvent.getMessage()) ? HtmlUtil.escape(auditEvent.getMessage()) : LanguageUtil.get(request, "none") %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="create-date" /></td>
								<td><%= (auditEvent.getCreateDate() != null) ? dateFormatDateTime.format(auditEvent.getCreateDate()) : LanguageUtil.get(request, "none") %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="resource-id" /></td>
								<td><%= HtmlUtil.escape(auditEvent.getClassPK()) %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="resource-name" /></td>
								<td>
									<%= HtmlUtil.escape(auditEvent.getClassName()) %>
									(<%= HtmlUtil.escape(ResourceActionsUtil.getModelResource(request, auditEvent.getClassName())) %>)
								</td>
							</tr>
							<tr>
								<td><liferay-ui:message key="resource-action" /></td>
								<td>
									<%= HtmlUtil.escape(auditEvent.getEventType()) %>
									(<%= HtmlUtil.escape(eventTypeAction) %>)
								</td>
							</tr>
							<tr>
								<td><liferay-ui:message key="user-id" /></td>
								<td><%= auditEvent.getUserId() %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="user-name" /></td>
								<td><%= HtmlUtil.escape(auditEvent.getUserName()) %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="client-host" /></td>
								<td><%= Validator.isNotNull(auditEvent.getClientHost()) ? HtmlUtil.escape(auditEvent.getClientHost()) : LanguageUtil.get(request, "none") %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="client-ip" /></td>
								<td><%= Validator.isNotNull(auditEvent.getClientIP()) ? HtmlUtil.escape(auditEvent.getClientIP()) : LanguageUtil.get(request, "none") %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="server-name" /></td>
								<td><%= Validator.isNotNull(auditEvent.getServerName()) ? HtmlUtil.escape(auditEvent.getServerName()) : LanguageUtil.get(request, "none") %></td>
							</tr>
							<tr>
								<td><liferay-ui:message key="additional-information" /></td>
								<td style="direction: ltr; text-align: left;">

									<%
									String additionalInfo = auditEvent.getAdditionalInfo();
									%>

									<c:choose>
										<c:when test='<%= Validator.isNotNull(additionalInfo) && !"null".equals(additionalInfo) %>'>

											<%
											try {
												JSONObject additionalInfoJSONObject = JSONFactoryUtil.createJSONObject(additionalInfo);

												for (String key : additionalInfoJSONObject.keySet()) {
											%>

													<c:choose>
														<c:when test='<%= "attributes".equals(key) %>'>

															<%
															JSONArray attributes = additionalInfoJSONObject.getJSONArray("attributes");
															%>

															<c:if test="<%= attributes != null %>">

																<%
																for (int i = 0; i < attributes.length(); i++) {
																	JSONObject attributeObj = attributes.getJSONObject(i);
																%>

																	<table class="table table-sm">
																		<tr>
																			<td><%= HtmlUtil.escape(attributeObj.getString("name")) %></td>
																			<td><%= HtmlUtil.escape(attributeObj.getString("oldValue")) %> &rarr; <%= HtmlUtil.escape(attributeObj.getString("newValue")) %></td>
																		</tr>
																	</table>

																<%
																}
																%>

															</c:if>
														</c:when>
														<c:otherwise>
															<table class="table table-sm">
																<tr>
																	<td><%= HtmlUtil.escape(key) %></td>
																	<td><%= HtmlUtil.escape(additionalInfoJSONObject.getString(key)) %></td>
																</tr>
															</table>
														</c:otherwise>
													</c:choose>

											<%
												}
											}
											catch (Exception exception) {
											%>

												<pre><%= HtmlUtil.escape(additionalInfo) %></pre>

											<%
											}
											%>

										</c:when>
										<c:otherwise>
											<%= LanguageUtil.get(request, "none") %>
										</c:otherwise>
									</c:choose>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</clay:sheet-section>
		</c:otherwise>
	</c:choose>
</clay:container-fluid>