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

package com.liferay.journal.web.internal.util;

import com.liferay.petra.encryptor.Encryptor;
import com.liferay.petra.encryptor.EncryptorException;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;

import java.nio.charset.StandardCharsets;

import java.security.Key;

import javax.crypto.spec.SecretKeySpec;

/**
 * @author Yousef Ghadiri
 */
public class JournalAiEditorUtil {

	public static String encryptData(
			String encryptionKey, String aiToken, String task,
			String htmlContent)
		throws EncryptorException {

		JSONObject jsonObject = JSONUtil.put(
			"content", htmlContent
		).put(
			"task", task
		).put(
			"token", aiToken
		);

		byte[] keyBytes = encryptionKey.getBytes(StandardCharsets.UTF_8);

		Key key = new SecretKeySpec(keyBytes, "AES");

		return Encryptor.encrypt(key, jsonObject.toString());
	}

}