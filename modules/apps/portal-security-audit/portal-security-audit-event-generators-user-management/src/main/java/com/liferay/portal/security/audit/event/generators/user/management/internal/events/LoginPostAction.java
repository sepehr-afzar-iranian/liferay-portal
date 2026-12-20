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

package com.liferay.portal.security.audit.event.generators.user.management.internal.events;

import com.liferay.portal.kernel.audit.AuditMessage;
import com.liferay.portal.kernel.audit.AuditRouter;
import com.liferay.portal.kernel.events.Action;
import com.liferay.portal.kernel.events.ActionException;
import com.liferay.portal.kernel.events.LifecycleAction;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.model.User;
import com.liferay.portal.kernel.model.UserTracker;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.UserLocalServiceUtil;
import com.liferay.portal.kernel.servlet.PortalSessionContext;
import com.liferay.portal.kernel.util.GetterUtil;
import com.liferay.portal.kernel.util.Portal;
import com.liferay.portal.kernel.util.PrefsPropsUtil;
import com.liferay.portal.kernel.util.PropsKeys;
import com.liferay.portal.kernel.util.PropsUtil;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.liveusers.LiveUsers;
import com.liferay.portal.security.audit.event.generators.constants.AuditConstants;
import com.liferay.portal.security.audit.event.generators.constants.EventTypes;
import com.liferay.portal.security.audit.event.generators.user.management.util.AuditMessageHelperUtil;
import com.liferay.portal.security.ldap.configuration.ConfigurationProvider;
import com.liferay.portal.security.ldap.configuration.LDAPServerConfiguration;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Yousef Ghadiri
 */
@Component(
	immediate = true, property = "key=login.events.post",
	service = LifecycleAction.class
)
public class LoginPostAction extends Action {

	@Override
	public void run(
			HttpServletRequest httpServletRequest,
			HttpServletResponse httpServletResponse)
		throws ActionException {

		try {
			User user = _portal.getUser(httpServletRequest);

			long userId = user.getUserId();

			String userFullName = user.getFullName();

			long ldapServerId = user.getLdapServerId();

			// The screen name is the account name used to log in (for AD, the
			// sAMAccountName), so the entry names the exact account

			AuditMessage auditMessage = new AuditMessage(
				EventTypes.LOGIN, user.getCompanyId(), userId, userFullName,
				User.class.getName(), String.valueOf(userId),
				AuditMessageHelperUtil.getMessage(
					EventTypes.LOGIN, null,
					userFullName + " (" + user.getScreenName() + ")",
					ldapServerId));

			boolean ldap = false;

			if (ldapServerId > 0) {
				ldap = true;
			}

			JSONObject additionalInfoJSONObject = JSONUtil.put(
				"ldap", ldap
			).put(
				"screenName", user.getScreenName()
			).put(
				"emailAddress", user.getEmailAddress()
			);

			if (ldap) {
				additionalInfoJSONObject.put("ldapServerId", ldapServerId);

				LDAPServerConfiguration ldapServerConfiguration =
					_ldapServerConfigurationProvider.getConfiguration(
						user.getCompanyId(), ldapServerId);

				if (ldapServerConfiguration != null) {
					additionalInfoJSONObject.put(
						"ldapServerName", ldapServerConfiguration.serverName());
				}
			}

			auditMessage.setAdditionalInfo(additionalInfoJSONObject);

			_auditRouter.route(auditMessage);
		}
		catch (Exception exception) {
			if (_log.isWarnEnabled()) {
				_log.warn("Unable to route audit message", exception);
			}
		}

		// The admin sets the timeout per instance; the servlet container never
		// sees it, so apply it to the session here

		try {
			int timeout = PrefsPropsUtil.getInteger(
				_portal.getCompanyId(httpServletRequest),
				PropsKeys.SESSION_TIMEOUT,
				GetterUtil.getInteger(PropsUtil.get(PropsKeys.SESSION_TIMEOUT)));

			if (timeout > 0) {
				HttpSession httpSession = httpServletRequest.getSession();

				httpSession.setMaxInactiveInterval(timeout * 60);
			}
		}
		catch (Exception exception) {
			if (_log.isWarnEnabled()) {
				_log.warn("Unable to set session timeout", exception);
			}
		}

		boolean expirePreviousSessionsOnLogin = Boolean.parseBoolean(
			PropsUtil.get(AuditConstants.EXPIRE_PREVIOUS_SESSIONS_ON_LOGIN));

		if (expirePreviousSessionsOnLogin) {
			try {
				long userId = Long.parseLong(
					httpServletRequest.getRemoteUser());

				long companyId = _companyLocalService.getCompanyIdByUserId(
					userId);

				Map<String, UserTracker> sessionUsers =
					LiveUsers.getSessionUsers(companyId);

				List<UserTracker> userTrackers = new ArrayList<>(
					sessionUsers.values());

				for (UserTracker userTracker : userTrackers) {
					if (userId != userTracker.getUserId()) {
						continue;
					}

					HttpSession userSession = PortalSessionContext.get(
						userTracker.getSessionId());

					if (Objects.equals(
							userSession, httpServletRequest.getSession())) {

						continue;
					}

					if (!Objects.equals(userSession, null)) {
						userSession.setAttribute(
							WebKeys.SESSION_TERMINATED_REASON,
							WebKeys.SIMULTANEOUS_LOGINS);

						String userFullName = null;

						try {
							User user = UserLocalServiceUtil.fetchUser(userId);
							if (user != null) {
								userFullName = user.getFullName();
							}
						} catch (Exception exception) {};

						StringBuilder sb = new StringBuilder();

						if (userFullName != null) {
							sb.append(userFullName);
						} else {
							sb.append(userId);
						}

						sb.append("'s session from IP ");
						sb.append(userTracker.getRemoteAddr());
						sb.append(" was expired due to a simultaneous login from IP ");
						sb.append(httpServletRequest.getRemoteAddr());

						AuditMessage auditMessage = new AuditMessage("INVALIDATE SESSION", companyId, userId, userFullName, User.class.getName(), String.valueOf(userId), sb.toString());

						auditMessage.setAdditionalInfo(
							JSONUtil.put(
								"expiredSessionIP", userTracker.getRemoteAddr()
							).put(
								"newSessionIP", httpServletRequest.getRemoteAddr()
							).put(
								"sessionId", userSession.getId()
							));

						_auditRouter.route(auditMessage);
					}
				}
			}
			catch (Exception exception) {
				if (_log.isWarnEnabled()) {
					_log.warn(
						"Unable to set expire attribute for user sessions",
						exception);
				}
			}
		}
	}

	@Reference(
		target = "(factoryPid=com.liferay.portal.security.ldap.configuration.LDAPServerConfiguration)",
		unbind = "-"
	)
	protected void setLDAPServerConfigurationProvider(
		ConfigurationProvider<LDAPServerConfiguration>
			ldapServerConfigurationProvider) {

		_ldapServerConfigurationProvider = ldapServerConfigurationProvider;
	}

	private static final Log _log = LogFactoryUtil.getLog(
		LoginPostAction.class);

	@Reference
	private AuditRouter _auditRouter;

	@Reference
	private CompanyLocalService _companyLocalService;

	private ConfigurationProvider<LDAPServerConfiguration>
		_ldapServerConfigurationProvider;

	@Reference
	private Portal _portal;

}