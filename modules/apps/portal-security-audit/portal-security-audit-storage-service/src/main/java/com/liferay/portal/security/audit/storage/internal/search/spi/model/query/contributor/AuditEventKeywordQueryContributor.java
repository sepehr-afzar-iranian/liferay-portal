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

package com.liferay.portal.security.audit.storage.internal.search.spi.model.query.contributor;

import com.liferay.petra.string.CharPool;
import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.search.BooleanClauseOccur;
import com.liferay.portal.kernel.search.BooleanQuery;
import com.liferay.portal.kernel.search.Field;
import com.liferay.portal.kernel.search.ParseException;
import com.liferay.portal.kernel.search.generic.BooleanQueryImpl;
import com.liferay.portal.kernel.search.generic.MatchQuery;
import com.liferay.portal.kernel.search.generic.TermQueryImpl;
import com.liferay.portal.kernel.search.generic.WildcardQueryImpl;
import com.liferay.portal.kernel.util.GetterUtil;
import com.liferay.portal.kernel.util.StringUtil;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.search.spi.model.query.contributor.KeywordQueryContributor;
import com.liferay.portal.search.spi.model.query.contributor.helper.KeywordQueryContributorHelper;
import com.liferay.portal.security.audit.storage.internal.search.AuditField;

import org.osgi.service.component.annotations.Component;

/**
 * @author Rafael Praxedes
 */
@Component(
	immediate = true,
	property = "indexer.class.name=com.liferay.portal.security.audit.storage.model.AuditEvent",
	service = KeywordQueryContributor.class
)
public class AuditEventKeywordQueryContributor
	implements KeywordQueryContributor {

	@Override
	public void contribute(
		String keywords, BooleanQuery booleanQuery,
		KeywordQueryContributorHelper keywordQueryContributorHelper) {

		if (Validator.isBlank(keywords)) {
			return;
		}

		String[] tokens = StringUtil.split(keywords.trim(), CharPool.SPACE);

		try {
			for (String token : tokens) {
				if (Validator.isBlank(token)) {
					continue;
				}

				BooleanQuery tokenQuery = _buildTokenQuery(token.trim());

				booleanQuery.add(tokenQuery, BooleanClauseOccur.MUST);
			}
		}
		catch (ParseException parseException) {
			if (_log.isWarnEnabled()) {
				_log.warn(
					"Unable to build audit keyword query for: " + keywords,
					parseException);
			}
		}
	}

	private BooleanQuery _buildTokenQuery(String token) throws ParseException {
		BooleanQuery tokenQuery = new BooleanQueryImpl();

		String lowerToken = StringUtil.toLowerCase(token);

		String wildcardToken = StringPool.STAR + token + StringPool.STAR;
		String wildcardLower = StringPool.STAR + lowerToken + StringPool.STAR;

		tokenQuery.add(
			new MatchQuery(AuditField.MESSAGE, token),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new MatchQuery(AuditField.ADDITIONAL_INFO, token),
			BooleanClauseOccur.SHOULD);

		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(Field.USER_NAME + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(AuditField.EVENT_TYPE + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(
					AuditField.SHORT_CLASS_NAME + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(AuditField.CLASS_NAME + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(AuditField.CLASS_PK, wildcardToken),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(AuditField.CLIENT_IP + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(AuditField.CLIENT_HOST + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(AuditField.SERVER_NAME + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);
		tokenQuery.add(
			new WildcardQueryImpl(
				Field.getSortableFieldName(AuditField.SESSION_ID + "_String"),
				wildcardLower),
			BooleanClauseOccur.SHOULD);

		long numericValue = GetterUtil.getLong(token, -1L);

		if (numericValue > 0) {
			tokenQuery.add(
				new TermQueryImpl(Field.USER_ID, String.valueOf(numericValue)),
				BooleanClauseOccur.SHOULD);
			tokenQuery.add(
				new TermQueryImpl(
					AuditField.SERVER_PORT, String.valueOf(numericValue)),
				BooleanClauseOccur.SHOULD);
		}

		return tokenQuery;
	}

	private static final Log _log = LogFactoryUtil.getLog(
		AuditEventKeywordQueryContributor.class);

}