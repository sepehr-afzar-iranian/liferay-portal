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

package com.liferay.portal.security.audit.storage.internal.search.spi.model;

import com.liferay.portal.kernel.search.Field;
import com.liferay.portal.search.contributor.constants.ContributorConstants;
import com.liferay.portal.search.contributor.sort.SortFieldNameTranslator;
import com.liferay.portal.security.audit.storage.internal.search.AuditField;

import org.osgi.service.component.annotations.Component;

/**
 * @author Drew Brokke
 */
@Component(
	immediate = true,
	property = ContributorConstants.ENTRY_CLASS_NAME_PROPERTY_KEY + "=com.liferay.portal.security.audit.storage.model.AuditEvent",
	service = SortFieldNameTranslator.class
)
public class AuditEventSortFieldNameTranslator
	implements SortFieldNameTranslator {

	@Override
	public String getSortFieldName(String orderByCol) {
		if (Field.CREATE_DATE.equals(orderByCol)) {
			return Field.getSortableFieldName(Field.CREATE_DATE);
		}
		else if (Field.USER_ID.equals(orderByCol)) {
			return Field.getSortableFieldName(Field.USER_ID + "_Number");
		}
		else if (Field.USER_NAME.equals(orderByCol)) {
			return Field.getSortableFieldName(Field.USER_NAME + "_String");
		}
		else if (AuditField.EVENT_TYPE.equals(orderByCol)) {
			return Field.getSortableFieldName(
				AuditField.EVENT_TYPE + "_String");
		}
		else if (AuditField.CLASS_NAME.equals(orderByCol) ||
				 AuditField.SHORT_CLASS_NAME.equals(orderByCol)) {

			return Field.getSortableFieldName(
				AuditField.SHORT_CLASS_NAME + "_String");
		}
		else if (AuditField.MESSAGE.equals(orderByCol)) {
			return Field.getSortableFieldName(AuditField.MESSAGE + "_String");
		}
		else if (AuditField.CLIENT_IP.equals(orderByCol)) {
			return Field.getSortableFieldName(AuditField.CLIENT_IP + "_String");
		}
		else if (AuditField.CLIENT_HOST.equals(orderByCol)) {
			return Field.getSortableFieldName(
				AuditField.CLIENT_HOST + "_String");
		}
		else if (AuditField.SERVER_NAME.equals(orderByCol)) {
			return Field.getSortableFieldName(
				AuditField.SERVER_NAME + "_String");
		}
		else if (AuditField.SERVER_PORT.equals(orderByCol)) {
			return Field.getSortableFieldName(
				AuditField.SERVER_PORT + "_Number");
		}

		return Field.getSortableFieldName(Field.CREATE_DATE);
	}

}