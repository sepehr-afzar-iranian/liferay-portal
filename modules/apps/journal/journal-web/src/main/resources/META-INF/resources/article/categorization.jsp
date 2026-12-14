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

boolean aiFeaturesEnabled = PropsValues.AI_FEATURES_ENABLED;
boolean hasTagsTaskPermission = AiAdminsReflectionUtil.hasPermission(themeDisplay.getUserId(), "editor.tags");
%>

<liferay-ui:error-marker
	key="<%= WebKeys.ERROR_SECTION %>"
	value="categorization"
/>

<aui:model-context bean="<%= article %>" model="<%= JournalArticle.class %>" />

<liferay-asset:asset-categories-error />

<liferay-asset:asset-tags-error />

<%
long classPK = 0;
double priority = 0;

if (article != null) {
	classPK = article.getResourcePrimKey();

	if (!article.isApproved() && (article.getVersion() != JournalArticleConstants.VERSION_DEFAULT)) {
		AssetEntry assetEntry = AssetEntryLocalServiceUtil.fetchEntry(JournalArticle.class.getName(), article.getPrimaryKey());

		if (assetEntry != null) {
			classPK = article.getPrimaryKey();
			priority = assetEntry.getPriority();
		}
	}
	else {
		AssetEntry assetEntry = AssetEntryLocalServiceUtil.fetchEntry(JournalArticle.class.getName(), article.getResourcePrimKey());

		if (assetEntry != null) {
			priority = assetEntry.getPriority();
		}
	}
}

DDMStructure ddmStructure = journalEditArticleDisplayContext.getDDMStructure();
%>

<liferay-asset:asset-categories-selector
	className="<%= JournalArticle.class.getName() %>"
	classPK="<%= classPK %>"
	classTypePK="<%= ddmStructure.getStructureId() %>"
	ignoreRequestValue="<%= journalEditArticleDisplayContext.isChangeStructure() %>"
	visibilityTypes="<%= AssetVocabularyConstants.VISIBILITY_TYPES %>"
/>

<div class="border-0 mb-0 sheet-subtitle text-uppercase">
	<liferay-ui:message key="other-metadata" />
</div>

<liferay-asset:asset-tags-selector
	className="<%= JournalArticle.class.getName() %>"
	classPK="<%= classPK %>"
	ignoreRequestValue="<%= journalEditArticleDisplayContext.isChangeStructure() %>"
/>

<c:if test="<%= aiFeaturesEnabled && hasTagsTaskPermission %>">
	<div class="ai-action-btns mt-2">
		<button class="ai-action-btn btn btn-sm" id="<portlet:namespace />suggestTagsButton" onclick="<portlet:namespace />suggestTags(event);" title="<%= LanguageUtil.get(request, "suggest-tags") %>" type="button">
			<span aria-hidden="true" class="ai-action-btn__icon">
				<svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14" xmlns="http://www.w3.org/2000/svg"><path d="M9.5 2l1.9 5.1L16.5 9l-5.1 1.9L9.5 16l-1.9-5.1L2.5 9l5.1-1.9L9.5 2zm8 8l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1 1.1-2.9zM18 2l.8 2.2L21 5l-2.2.8L18 8l-.8-2.2L15 5l2.2-.8L18 2z" /></svg>
			</span>
			<span aria-hidden="true" class="ai-action-btn__spinner"></span>

			<span class="ai-action-btn__label"><liferay-ui:message key="suggest-tags" /></span>
		</button>
	</div>
</c:if>

<aui:input cssClass="form-control-sm" label="priority" name="assetPriority" type="text" value="<%= priority %>" wrapperCssClass="mb-3">
	<aui:validator name="number" />

	<aui:validator name="min">[0]</aui:validator>
</aui:input>

<c:if test="<%= CustomAttributesUtil.hasCustomAttributes(company.getCompanyId(), JournalArticle.class.getName(), classPK, null) %>">
	<liferay-expando:custom-attribute-list
		className="<%= JournalArticle.class.getName() %>"
		classPK="<%= (article != null) ? article.getPrimaryKey() : 0 %>"
		editable="<%= true %>"
		label="<%= true %>"
	/>
</c:if>

<c:if test="<%= aiFeaturesEnabled && hasTagsTaskPermission %>">
	<%@ include file="/ai_editor_common.jspf" %>

	<aui:script>
		function <portlet:namespace />addAiTags(tagNames) {
			var container = document.querySelector('[id$="assetTagsSelector"]');
			var input =
				container && container.querySelector('input.form-control-inset');

			if (!input) {
				throw new Error(
					'<%= UnicodeLanguageUtil.get(request, "an-unexpected-error-occurred") %>'
				);
			}

			var valueSetter = Object.getOwnPropertyDescriptor(
				window.HTMLInputElement.prototype,
				'value'
			).set;

			// The tag selector is a React input: set the value natively and press
			// Enter, one tag at a time

			return tagNames.reduce(function (promise, tagName) {
				return promise.then(function () {
					valueSetter.call(input, tagName);

					input.dispatchEvent(new Event('input', {bubbles: true}));
					input.dispatchEvent(
						new KeyboardEvent('keydown', {
							bubbles: true,
							cancelable: true,
							code: 'Enter',
							key: 'Enter',
							keyCode: 13,
							which: 13,
						})
					);

					return new Promise(function (resolve) {
						setTimeout(resolve, 100);
					});
				});
			}, Promise.resolve());
		}

		function <portlet:namespace />suggestTags(event) {
			event.preventDefault();

			<portlet:namespace />runAiButton(
				'<portlet:namespace />suggestTagsButton',
				function () {
					return <portlet:namespace />runAiTask(
						'editor.tags',
						<portlet:namespace />getContentHtml()
					).then(function (response) {
						var tagNames = Array.isArray(response.tags)
							? response.tags
							: response.modifiedContent.split(/[\n,;\u060C]+/);

						return <portlet:namespace />addAiTags(
							tagNames
								.map(function (tagName) {
									return String(tagName).trim();
								})
								.filter(Boolean)
						);
					});
				}
			);
		}
	</aui:script>
</c:if>