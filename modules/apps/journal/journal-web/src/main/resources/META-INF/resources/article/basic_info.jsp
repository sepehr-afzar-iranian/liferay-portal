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
JournalArticle article = journalDisplayContext.getArticle();

JournalEditArticleDisplayContext journalEditArticleDisplayContext = new JournalEditArticleDisplayContext(request, liferayPortletResponse, article);

DDMStructure ddmStructure = journalEditArticleDisplayContext.getDDMStructure();

boolean aiFeaturesEnabled = PropsValues.AI_FEATURES_ENABLED;
boolean hasFixTaskPermission = AiAdminsReflectionUtil.hasPermission(themeDisplay.getUserId(), "editor.fix");
boolean hasSummarizeTaskPermission = AiAdminsReflectionUtil.hasPermission(themeDisplay.getUserId(), "editor.summarize");
%>

<aui:input name="ddmStructureKey" type="hidden" value="<%= ddmStructure.getStructureKey() %>" />

<c:if test="<%= journalWebConfiguration.changeableDefaultLanguage() %>">
	<div id="<%= liferayPortletResponse.getNamespace() + "-change-default-language" %>">
		<react:component
			module="js/ChangeDefaultLanguage.es"
			props="<%= journalEditArticleDisplayContext.getChangeDefaultLanguageData() %>"
			servletContext="<%= application %>"
		/>
	</div>
</c:if>

<p class="article-structure">
	<b><liferay-ui:message key="structure" /></b>: <%= HtmlUtil.escape(ddmStructure.getName(locale)) %>
</p>

<c:if test="<%= (article != null) && !article.isNew() && (journalEditArticleDisplayContext.getClassNameId() == JournalArticleConstants.CLASS_NAME_ID_DEFAULT) %>">
	<p class="article-version-status">
		<b><liferay-ui:message key="version" /></b>: <%= article.getVersion() %>

		<clay:label
			cssClass="ml-2 text-uppercase"
			displayType="<%= WorkflowConstants.getStatusStyle(article.getStatus()) %>"
			label="<%= WorkflowConstants.getStatusLabel(article.getStatus()) %>"
		/>
	</p>
</c:if>

<c:choose>
	<c:when test="<%= !journalWebConfiguration.journalArticleForceAutogenerateId() && (journalEditArticleDisplayContext.getClassNameId() == JournalArticleConstants.CLASS_NAME_ID_DEFAULT) %>">
		<div class="article-id">
			<label for="<portlet:namespace />newArticleId"><liferay-ui:message key="id" /></label>

			<aui:input label="" name="newArticleId" type="text" value="<%= (article != null) ? article.getArticleId() : StringPool.BLANK %>" wrapperCssClass="mb-1" />

			<%
			String taglibOnChange = "Liferay.Util.toggleDisabled('#" + liferayPortletResponse.getNamespace() + "newArticleId', event.target.checked);";
			%>

			<aui:input checked="<%= false %>" label="autogenerate-id" name="autoArticleId" onChange="<%= taglibOnChange %>" type="checkbox" value="<%= false %>" wrapperCssClass="mb-3" />
		</div>

		<aui:script>
			Liferay.Util.disableToggleBoxes(
				'<portlet:namespace />autoArticleId',
				'<portlet:namespace />newArticleId',
				true
			);
		</aui:script>
	</c:when>
	<c:otherwise>
		<aui:input name="newArticleId" type="hidden" />
		<aui:input name="autoArticleId" type="hidden" value="<%= true %>" />

		<c:if test="<%= (article != null) && !article.isNew() && (journalEditArticleDisplayContext.getClassNameId() == JournalArticleConstants.CLASS_NAME_ID_DEFAULT) %>">
			<p class="article-id">
				<b><liferay-ui:message key="id" /></b>: <%= article.getArticleId() %>
			</p>
		</c:if>
	</c:otherwise>
</c:choose>

<div>
	<label for="<portlet:namespace />descriptionMapAsXML"><liferay-ui:message key="summary" /></label>

	<liferay-ui:input-localized
		availableLocales="<%= journalEditArticleDisplayContext.getAvailableLocales() %>"
		cssClass="form-control"
		defaultLanguageId="<%= journalEditArticleDisplayContext.getDefaultArticleLanguageId() %>"
		editorName="ckeditor"
		formName="fm"
		ignoreRequestValue="<%= journalEditArticleDisplayContext.isChangeStructure() %>"
		name="descriptionMapAsXML"
		selectedLanguageId="<%= journalEditArticleDisplayContext.getSelectedLanguageId() %>"
		type="editor"
		xml="<%= (article != null) ? article.getDescriptionMapAsXML() : StringPool.BLANK %>"
	/>

	<c:if test="<%= aiFeaturesEnabled %>">
		<div class="ai-action-btns mt-2">
			<c:if test="<%= aiFeaturesEnabled && hasSummarizeTaskPermission %>">
				<button class="ai-action-btn btn btn-sm" id="<portlet:namespace />pullContentToSummaryBtn" onclick="<portlet:namespace />pullFromContentEditor(event);" title="<%= LanguageUtil.get(request, "summarize-content") %>" type="button">
					<span aria-hidden="true" class="ai-action-btn__icon">
						<svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M9.5 2l1.9 5.1L16.5 9l-5.1 1.9L9.5 16l-1.9-5.1L2.5 9l5.1-1.9L9.5 2zm8 8l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1 1.1-2.9zM18 2l.8 2.2L21 5l-2.2.8L18 8l-.8-2.2L15 5l2.2-.8L18 2z" /></svg>
					</span>
					<span aria-hidden="true" class="ai-action-btn__spinner"></span>

					<span class="ai-action-btn__label"><liferay-ui:message key="summarize-content" /></span>
				</button>
			</c:if>

			<c:if test="<%= aiFeaturesEnabled && hasFixTaskPermission %>">
				<button class="ai-action-btn btn btn-sm" id="<portlet:namespace />fixSummaryBtn" onclick="<portlet:namespace />fixSummaryEditorContent(event);" title="<%= LanguageUtil.get(request, "improve-content") %>" type="button">
					<span aria-hidden="true" class="ai-action-btn__icon">
						<svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M9.5 2l1.9 5.1L16.5 9l-5.1 1.9L9.5 16l-1.9-5.1L2.5 9l5.1-1.9L9.5 2zm8 8l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1 1.1-2.9zM18 2l.8 2.2L21 5l-2.2.8L18 8l-.8-2.2L15 5l2.2-.8L18 2z" /></svg>
					</span>
					<span aria-hidden="true" class="ai-action-btn__spinner"></span>

					<span class="ai-action-btn__label"><liferay-ui:message key="improve-content" /></span>
				</button>
			</c:if>
		</div>
	</c:if>
</div>

<c:if test="<%= aiFeaturesEnabled %>">
	<%@ include file="/ai_editor_common.jspf" %>

	<aui:script>
		function <portlet:namespace />pullFromContentEditor(event) {
			event.preventDefault();

			<portlet:namespace />runAiButton(
				'<portlet:namespace />pullContentToSummaryBtn',
				function () {
					var summaryEditor = <portlet:namespace />getSummaryEditor();

					if (!summaryEditor) {
						throw new Error(
							'<%= UnicodeLanguageUtil.get(request, "an-unexpected-error-occurred") %>'
						);
					}

					var contentHtml = <portlet:namespace />getContentHtml();

					if (
						<portlet:namespace />hasAiText(contentHtml) &&
						!<portlet:namespace />confirmAiReplace(summaryEditor.getData())
					) {
						return;
					}

					return <portlet:namespace />runAiTask(
						'editor.summarize',
						contentHtml
					).then(function (response) {
						summaryEditor.setData(response.modifiedContent);
					});
				}
			);
		}

		function <portlet:namespace />fixSummaryEditorContent(event) {
			event.preventDefault();

			<portlet:namespace />runAiButton(
				'<portlet:namespace />fixSummaryBtn',
				function () {
					var summaryEditor = <portlet:namespace />getSummaryEditor();

					if (!summaryEditor) {
						throw new Error(
							'<%= UnicodeLanguageUtil.get(request, "an-unexpected-error-occurred") %>'
						);
					}

					return <portlet:namespace />runAiTask(
						'editor.fix',
						summaryEditor.getData()
					).then(function (response) {
						summaryEditor.setData(response.modifiedContent);
					});
				}
			);
		}
	</aui:script>
</c:if>