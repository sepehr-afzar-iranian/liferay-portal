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

package com.liferay.layout.admin.web.internal.util;

import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;

import java.lang.reflect.Method;

import org.osgi.framework.Bundle;
import org.osgi.framework.BundleContext;
import org.osgi.framework.FrameworkUtil;
import org.osgi.framework.wiring.BundleWiring;

/**
 * @author Yousef Ghadiri
 */
public class AiAdminsReflectionUtil {

	public static String getAdminAiTokenByPortalUserId(long portalUserId) {
		try {
			Class<?> clazz = _loadTargetClass();

			Method method = clazz.getMethod(
				"getAdminAiTokenByPortalUserId", long.class);

			return (String)method.invoke(null, portalUserId);
		}
		catch (Exception exception) {
			_log.error(
				"Failed to invoke method: getAdminAiTokenByPortalUserId",
				exception);

			return null;
		}
	}

	public static boolean hasPermission(
		long portalUserId, String permissionKey) {

		try {
			Class<?> clazz = _loadTargetClass();

			Method method = clazz.getMethod(
				"hasPermission", long.class, String.class);

			return (boolean)method.invoke(null, portalUserId, permissionKey);
		}
		catch (Exception exception) {
			_log.error("Failed to invoke method: hasPermission", exception);

			return false;
		}
	}

	private static Class<?> _loadTargetClass() throws ClassNotFoundException {
		Bundle currentBundle = FrameworkUtil.getBundle(
			AiAdminsReflectionUtil.class);

		BundleContext bundleContext = currentBundle.getBundleContext();

		for (Bundle bundle : bundleContext.getBundles()) {
			if (_BUNDLE_SYMBOLIC_NAME.equals(bundle.getSymbolicName())) {
				BundleWiring bundleWiring = bundle.adapt(BundleWiring.class);

				ClassLoader classLoader = bundleWiring.getClassLoader();

				return classLoader.loadClass(_CLASS_NAME);
			}
		}

		throw new ClassNotFoundException(
			"Bundle not found: " + _BUNDLE_SYMBOLIC_NAME);
	}

	private static final String _BUNDLE_SYMBOLIC_NAME =
		"ir.sain.plugin.ai.admins.manager.api";

	private static final String _CLASS_NAME =
		"ir.sain.plugin.ai.admins.manager.service.AiAdminLocalServiceUtil";

	private static final Log _log = LogFactoryUtil.getLog(
		AiAdminsReflectionUtil.class);

}