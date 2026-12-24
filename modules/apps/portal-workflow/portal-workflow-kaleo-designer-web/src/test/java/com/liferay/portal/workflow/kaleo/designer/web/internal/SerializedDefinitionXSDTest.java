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

package com.liferay.portal.workflow.kaleo.designer.web.internal;

import com.liferay.portal.test.rule.LiferayUnitTestRule;

import java.io.File;

import javax.xml.XMLConstants;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.Schema;
import javax.xml.validation.SchemaFactory;
import javax.xml.validation.Validator;

import org.junit.Assert;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;

/**
 * Validates the definitions that the designer's JavaScript serializer wrote to
 * <code>test/output</code> (see <code>roundTrip.spec.js</code>) against the
 * 7.3 workflow definition schema.
 *
 * @author Yousef Ghadiri
 */
public class SerializedDefinitionXSDTest {

	@ClassRule
	@Rule
	public static final LiferayUnitTestRule liferayUnitTestRule =
		LiferayUnitTestRule.INSTANCE;

	@Test
	public void testSerializedDefinitionsAreValid() throws Exception {
		File outputDir = new File("test/output");

		File[] files = outputDir.listFiles(
			(dir, name) -> name.endsWith(".xml"));

		Assert.assertNotNull(
			"Run yarn test first to generate " + outputDir.getAbsolutePath(),
			files);
		Assert.assertTrue(
			"No serialized definitions in " + outputDir.getAbsolutePath(),
			files.length > 0);

		SchemaFactory schemaFactory = SchemaFactory.newInstance(
			XMLConstants.W3C_XML_SCHEMA_NS_URI);

		Schema schema = schemaFactory.newSchema(_getSchemaFile());

		StringBuilder sb = new StringBuilder();

		for (File file : files) {
			Validator validator = schema.newValidator();

			try {
				validator.validate(new StreamSource(file));
			}
			catch (Exception exception) {
				sb.append(file.getName());
				sb.append(": ");
				sb.append(exception.getMessage());
				sb.append('\n');
			}
		}

		Assert.assertEquals("", sb.toString());
	}

	private File _getSchemaFile() {
		File dir = new File("");

		dir = dir.getAbsoluteFile();

		while (dir != null) {
			File file = new File(
				dir, "definitions/liferay-workflow-definition_7_3_0.xsd");

			if (file.exists()) {
				return file;
			}

			dir = dir.getParentFile();
		}

		throw new IllegalStateException(
			"Unable to find liferay-workflow-definition_7_3_0.xsd");
	}

}