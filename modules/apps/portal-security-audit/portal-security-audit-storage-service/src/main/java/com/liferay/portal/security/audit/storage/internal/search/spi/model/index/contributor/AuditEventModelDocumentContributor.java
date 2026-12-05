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

package com.liferay.portal.security.audit.storage.internal.search.spi.model.index.contributor;

import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.search.Document;
import com.liferay.portal.kernel.search.Field;
import com.liferay.portal.kernel.service.ClassNameLocalService;
import com.liferay.portal.kernel.util.Portal;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.search.spi.model.index.contributor.ModelDocumentContributor;
import com.liferay.portal.security.audit.storage.internal.search.AuditField;
import com.liferay.portal.security.audit.storage.model.AuditEvent;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Mohammad Mehdi Tamehri
 */
@Component(
	immediate = true,
	property = "indexer.class.name=com.liferay.portal.security.audit.storage.model.AuditEvent",
	service = ModelDocumentContributor.class
)
public class AuditEventModelDocumentContributor
	implements ModelDocumentContributor<AuditEvent> {

	@Override
	public void contribute(Document document, AuditEvent auditEvent) {
		try {
			document.addKeyword(
				Field.CLASS_NAME_ID,
				classNameLocalService.getClassNameId(AuditEvent.class));

			document.addKeyword(Field.CLASS_PK, auditEvent.getClassPK());

			document.addKeywordSortable(
				AuditField.CLASS_NAME, auditEvent.getClassName());

			document.addKeywordSortable(
				AuditField.SHORT_CLASS_NAME,
				_getShortClassName(auditEvent.getClassName()));

			document.addNumberSortable(Field.USER_ID, auditEvent.getUserId());

			String userName = portal.getUserName(
				auditEvent.getUserId(), auditEvent.getUserName());

			document.addKeywordSortable(Field.USER_NAME, userName);
			document.addKeyword(Field.USER_NAME, userName, true);

			document.addKeyword(Field.COMPANY_ID, auditEvent.getCompanyId());

			document.addDate(Field.CREATE_DATE, auditEvent.getCreateDate());

			document.addKeywordSortable(
				AuditField.EVENT_TYPE, auditEvent.getEventType());

			document.addTextSortable(
				AuditField.MESSAGE, auditEvent.getMessage());

			document.addKeywordSortable(
				AuditField.CLIENT_HOST, auditEvent.getClientHost());

			document.addKeywordSortable(
				AuditField.CLIENT_IP, auditEvent.getClientIP());

			document.addKeywordSortable(
				AuditField.SERVER_NAME, auditEvent.getServerName());

			document.addNumberSortable(
				AuditField.SERVER_PORT, auditEvent.getServerPort());

			document.addKeywordSortable(
				AuditField.SESSION_ID, auditEvent.getSessionID());

			document.addText(
				AuditField.ADDITIONAL_INFO, auditEvent.getAdditionalInfo());
		}
		catch (Exception exception) {
			if (_log.isDebugEnabled()) {
				_log.debug(exception, exception);
			}
		}
	}

	@Reference
	protected ClassNameLocalService classNameLocalService;

	@Reference
	protected Portal portal;

	private String _getShortClassName(String className) {
		String shortClassName = null;

		if (Validator.isNotNull(className)) {
			shortClassName = className.substring(
				className.lastIndexOf('.') + 1);
		}

		return shortClassName;
	}

	private static final Log _log = LogFactoryUtil.getLog(
		AuditEventModelDocumentContributor.class);

}