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
Layout selLayout = layoutsAdminDisplayContext.getSelLayout();

String defaultLanguageId = LocaleUtil.toLanguageId(PortalUtil.getSiteDefaultLocale(selLayout.getGroupId()));

String sourceLanguageId = defaultLanguageId.equals("en_US") ? "en_US" : "fa_IR";

String targetLanguageId = sourceLanguageId.equals("en_US") ? "fa_IR" : "en_US";

String editLayoutURL = selLayout.isTypeContent() ? layoutsAdminDisplayContext.getEditLayoutURL(selLayout) : null;
%>

<portlet:resourceURL id="/layout_admin/ai_translate_collect" var="collectURL" />

<portlet:resourceURL id="/layout_admin/ai_translate_apply" var="applyURL" />

<clay:container-fluid
	cssClass="pt-3"
>
	<div class="alert alert-danger hide" id="<portlet:namespace />error" role="alert"></div>

	<div class="alert alert-info hide" id="<portlet:namespace />result" role="status"></div>

	<div class="form-row">
		<div class="col form-group">
			<label for="<portlet:namespace />sourceLanguageId"><liferay-ui:message key="from-language" /></label>

			<select class="form-control" id="<portlet:namespace />sourceLanguageId">

				<%
				for (Locale availableLocale : LanguageUtil.getAvailableLocales(selLayout.getGroupId())) {
					String languageId = LocaleUtil.toLanguageId(availableLocale);
				%>

					<option <%= languageId.equals(sourceLanguageId) ? "selected" : "" %> value="<%= languageId %>"><%= HtmlUtil.escape(availableLocale.getDisplayName(locale)) %></option>

				<%
				}
				%>

			</select>
		</div>

		<div class="col form-group">
			<label for="<portlet:namespace />targetLanguageId"><liferay-ui:message key="to-language" /></label>

			<select class="form-control" id="<portlet:namespace />targetLanguageId">

				<%
				for (Locale availableLocale : LanguageUtil.getAvailableLocales(selLayout.getGroupId())) {
					String languageId = LocaleUtil.toLanguageId(availableLocale);
				%>

					<option <%= languageId.equals(targetLanguageId) ? "selected" : "" %> value="<%= languageId %>"><%= HtmlUtil.escape(availableLocale.getDisplayName(locale)) %></option>

				<%
				}
				%>

			</select>
		</div>
	</div>

	<button class="ai-action-btn btn btn-sm" id="<portlet:namespace />translateButton" type="button">
		<span aria-hidden="true" class="ai-action-btn__spinner"></span>

		<span><liferay-ui:message key="translate" /></span>
	</button>

	<div class="hide mt-4" id="<portlet:namespace />review">
		<p class="text-secondary"><liferay-ui:message key="review-translations" /></p>

		<div id="<portlet:namespace />settingsFields"></div>

		<p id="<portlet:namespace />fragmentCount"></p>

		<button class="btn btn-primary btn-sm" id="<portlet:namespace />saveButton" type="button">
			<liferay-ui:message key="save" />
		</button>
	</div>

	<c:if test="<%= editLayoutURL != null %>">
		<a class="hide mt-3" href="<%= HtmlUtil.escapeHREF(editLayoutURL) %>" id="<portlet:namespace />openInEditor" target="_parent">
			<liferay-ui:message key="open-in-editor" />
		</a>
	</c:if>
</clay:container-fluid>

<style>
	.ai-action-btn {
		align-items: center;
		background: linear-gradient(135deg, #6a5cff 0%, #a35cff 50%, #ff5c9d 100%);
		border: 0;
		border-radius: 999px;
		color: #fff;
		display: inline-flex;
		font-weight: 600;
		gap: 0.4rem;
	}

	.ai-action-btn:hover:not(:disabled),
	.ai-action-btn:focus-visible {
		color: #fff;
	}

	.ai-action-btn__spinner {
		animation: ai-action-btn-spin 0.7s linear infinite;
		border: 2px solid rgba(255, 255, 255, 0.4);
		border-radius: 50%;
		border-top-color: #fff;
		display: none;
		height: 14px;
		width: 14px;
	}

	.ai-action-btn.is-loading .ai-action-btn__spinner {
		display: inline-block;
	}

	@keyframes ai-action-btn-spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>

<aui:script>
	(function () {

		// module language keys are not reachable from Liferay.Language.get in inline scripts

		var messages = {
			'an-unexpected-error-occurred':
				'<%= HtmlUtil.escapeJS(LanguageUtil.get(request, "an-unexpected-error-occurred")) %>',
			'nothing-to-translate':
				'<%= HtmlUtil.escapeJS(LanguageUtil.get(request, "nothing-to-translate")) %>',
			'x-fields-skipped':
				'<%= HtmlUtil.escapeJS(LanguageUtil.get(request, "x-fields-skipped")) %>',
			'x-fields-translated':
				'<%= HtmlUtil.escapeJS(LanguageUtil.get(request, "x-fields-translated")) %>',
			'x-fragment-texts-will-go-to-the-draft':
				'<%= HtmlUtil.escapeJS(LanguageUtil.get(request, "x-fragment-texts-will-go-to-the-draft")) %>',
		};
		var ns = '<portlet:namespace />';
		var plid = '<%= selLayout.getPlid() %>';
		var items = null;
		var languages = null;

		function byId(id) {
			return document.getElementById(ns + id);
		}

		function show(id, message) {
			var element = byId(id);

			element.textContent = message || '';
			element.classList.toggle('hide', !message);
		}

		function setLoading(button, loading) {
			button.classList.toggle('is-loading', loading);
			button.disabled = loading;
			button.setAttribute('aria-busy', loading ? 'true' : 'false');
		}

		function post(url, params) {
			var body = new URLSearchParams();

			Object.keys(params).forEach(function (key) {
				body.append(ns + key, params[key]);
			});

			return fetch(url, {
				body: body,
				credentials: 'include',
				headers: {'x-csrf-token': Liferay.authToken},
				method: 'POST',
			}).then(function (response) {
				return response.json();
			});
		}

		function fail(error) {
			show(
				'error',
				(error && error.message) ||
					error ||
					messages['an-unexpected-error-occurred']
			);
		}

		function renderReview(settings) {
			var container = byId('settingsFields');

			container.innerHTML = '';

			Object.keys(items).forEach(function (key, index) {
				if (key.indexOf('f:') === 0) {
					return;
				}

				var group = document.createElement('div');
				var label = document.createElement('label');
				var input = document.createElement('input');

				group.className = 'form-group';

				input.className = 'form-control';
				input.dataset.key = key;
				input.id = ns + 'setting' + index;
				input.value = items[key];

				label.htmlFor = input.id;
				label.textContent = settings[key] || key;

				group.appendChild(label);
				group.appendChild(input);
				container.appendChild(group);
			});

			var fragmentCount = Object.keys(items).filter(function (key) {
				return key.indexOf('f:') === 0;
			}).length;

			show(
				'fragmentCount',
				fragmentCount
					? Liferay.Util.sub(
							messages['x-fragment-texts-will-go-to-the-draft'],
							fragmentCount
					  )
					: ''
			);

			byId('review').classList.remove('hide');
		}

		byId('translateButton').addEventListener('click', function () {
			var button = byId('translateButton');

			languages = {
				plid: plid,
				sourceLanguageId: byId('sourceLanguageId').value,
				targetLanguageId: byId('targetLanguageId').value,
			};

			show('error');
			show('result');
			byId('review').classList.add('hide');
			setLoading(button, true);

			post('<%= collectURL %>', languages)
				.then(function (data) {
					if (data.error) {
						throw data.error;
					}

					if (data.empty) {
						show('result', messages['nothing-to-translate']);

						return;
					}

					return fetch(data.url, {
						body: JSON.stringify({
							edata: data.edata,
							token: data.portalToken,
						}),
						headers: {'Content-Type': 'application/json'},
						method: 'POST',
					})
						.then(function (response) {
							return response.json();
						})
						.then(function (response) {
							if (
								response.error ||
								response.modifiedContent === undefined
							) {
								throw response.error;
							}

							items =
								JSON.parse(response.modifiedContent).items || {};

							renderReview(data.settings || {});
						});
				})
				.catch(fail)
				.finally(function () {
					setLoading(button, false);
				});
		});

		byId('saveButton').addEventListener('click', function () {
			var button = byId('saveButton');

			byId('settingsFields')
				.querySelectorAll('input')
				.forEach(function (input) {
					items[input.dataset.key] = input.value;
				});

			show('error');
			setLoading(button, true);

			post(
				'<%= applyURL %>',
				Object.assign({items: JSON.stringify(items)}, languages)
			)
				.then(function (data) {
					if (data.error) {
						throw data.error;
					}

					byId('review').classList.add('hide');

					var message = Liferay.Util.sub(
						messages['x-fields-translated'],
						data.translated
					);

					if (data.skipped) {
						message +=
							' ' +
							Liferay.Util.sub(
								messages['x-fields-skipped'],
								data.skipped
							);
					}

					show('result', message);

					var openInEditor = byId('openInEditor');

					if (openInEditor) {
						openInEditor.classList.remove('hide');
					}
				})
				.catch(fail)
				.finally(function () {
					setLoading(button, false);
				});
		});
	})();
</aui:script>