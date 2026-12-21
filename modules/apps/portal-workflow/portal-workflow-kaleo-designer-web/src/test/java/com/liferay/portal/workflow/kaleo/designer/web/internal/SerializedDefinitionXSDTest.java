/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.portal.workflow.kaleo.designer.web.internal;

import java.io.File;

import javax.xml.XMLConstants;
import javax.xml.transform.stream.StreamSource;
import javax.xml.validation.Schema;
import javax.xml.validation.SchemaFactory;
import javax.xml.validation.Validator;

import org.junit.Assert;
import org.junit.Test;

/**
 * Validates the definitions that the designer's JavaScript serializer wrote to
 * <code>test/output</code> (see <code>roundTrip.spec.js</code>) against the
 * 7.3 workflow definition schema.
 */
public class SerializedDefinitionXSDTest {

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
		File dir = new File("").getAbsoluteFile();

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
