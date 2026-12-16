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

package com.liferay.petra.json.web.service.client.internal;

import com.liferay.petra.json.web.service.client.JSONWebServiceException;
import com.liferay.petra.json.web.service.client.keystore.KeyStoreLoader;
import com.liferay.petra.json.web.service.client.server.simulator.HTTPSServerSimulator;
import com.liferay.petra.json.web.service.client.server.simulator.constants.SimulatorConstants;
import com.liferay.portal.test.rule.LiferayUnitTestRule;

import java.security.KeyStore;

import java.util.Arrays;
import java.util.List;
import java.util.Map;

import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;

import org.junit.Assert;
import org.junit.Assume;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;

/**
 * @author Igor Beslic
 */
public class JSONWebServiceClientImplSSLGetTest
	extends BaseJSONWebServiceClientTestCase {

	@ClassRule
	@Rule
	public static final LiferayUnitTestRule liferayUnitTestRule =
		LiferayUnitTestRule.INSTANCE;

	@Test
	public void test200OKOnGetIfTLS11() throws Exception {

		// JDK 8u291 and later disable TLS 1.1 by default

		SSLContext sslContext = SSLContext.getDefault();

		SSLParameters sslParameters = sslContext.getDefaultSSLParameters();

		List<String> protocols = Arrays.asList(sslParameters.getProtocols());

		Assume.assumeTrue(protocols.contains("TLSv1.1"));

		HTTPSServerSimulator.start("TLSv1.1");

		JSONWebServiceClientImpl jsonWebServiceClientImpl =
			_createJsonWebServiceClient();

		try {
			String json = jsonWebServiceClientImpl.doGet(
				"/testGet/", getParameters("200"));

			Assert.assertTrue(
				json,
				json.contains(
					SimulatorConstants.HTTP_PARAMETER_RESPOND_WITH_STATUS));
		}
		finally {
			HTTPSServerSimulator.stop();
		}
	}

	@Test
	public void test200OKOnGetIfTLS12() throws Exception {
		HTTPSServerSimulator.start("TLSv1.2");

		JSONWebServiceClientImpl jsonWebServiceClientImpl =
			_createJsonWebServiceClient();

		String json = jsonWebServiceClientImpl.doGet(
			"/testGet/", getParameters("200"));

		HTTPSServerSimulator.stop();

		Assert.assertTrue(
			json,
			json.contains(
				SimulatorConstants.HTTP_PARAMETER_RESPOND_WITH_STATUS));
	}

	@Test(expected = JSONWebServiceException.class)
	public void testJSONWebServiceExceptionOnGetIfTLS10() throws Exception {
		System.setProperty("https.protocols", "TLSv1.1");

		HTTPSServerSimulator.start("TLSv1");

		JSONWebServiceClientImpl jsonWebServiceClientImpl =
			_createJsonWebServiceClient();

		try {
			String json = jsonWebServiceClientImpl.doGet(
				"/testGet/", getParameters("200"));

			Assert.assertTrue(
				json,
				json.contains(
					SimulatorConstants.HTTP_PARAMETER_RESPOND_WITH_STATUS));
		}
		finally {
			HTTPSServerSimulator.stop();

			System.clearProperty("https.protocols");
		}
	}

	private JSONWebServiceClientImpl _createJsonWebServiceClient()
		throws Exception {

		JSONWebServiceClientImpl jsonWebServiceClientImpl =
			new JSONWebServiceClientImpl();

		Map<String, Object> properties = getBaseProperties();

		properties.put(
			"headers", "headerKey1=headerValue1;Accept=application/json;");
		properties.put("hostPort", HTTPSServerSimulator.getPort());

		KeyStoreLoader keyStoreLoader = new KeyStoreLoader();

		KeyStore keyStore = keyStoreLoader.getKeyStore(
			"localhost.jks", "liferay");

		properties.put("keyStore", keyStore);

		properties.put("protocol", "https");

		jsonWebServiceClientImpl.activate(properties);

		return jsonWebServiceClientImpl;
	}

}