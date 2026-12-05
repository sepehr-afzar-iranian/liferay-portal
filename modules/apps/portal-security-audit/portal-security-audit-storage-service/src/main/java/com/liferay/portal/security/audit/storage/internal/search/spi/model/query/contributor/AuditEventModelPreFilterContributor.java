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

import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.search.BooleanClauseOccur;
import com.liferay.portal.kernel.search.Field;
import com.liferay.portal.kernel.search.SearchContext;
import com.liferay.portal.kernel.search.filter.BooleanFilter;
import com.liferay.portal.kernel.search.filter.DateRangeTermFilter;
import com.liferay.portal.kernel.search.filter.QueryFilter;
import com.liferay.portal.kernel.search.filter.TermsFilter;
import com.liferay.portal.kernel.search.generic.WildcardQueryImpl;
import com.liferay.portal.kernel.util.ArrayUtil;
import com.liferay.portal.kernel.util.FastDateFormatFactoryUtil;
import com.liferay.portal.kernel.util.GetterUtil;
import com.liferay.portal.kernel.util.StringUtil;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.search.spi.model.query.contributor.ModelPreFilterContributor;
import com.liferay.portal.search.spi.model.registrar.ModelSearchSettings;
import com.liferay.portal.security.audit.storage.internal.search.AuditField;

import java.text.Format;

import java.util.Date;

import org.osgi.service.component.annotations.Component;

/**
 * @author Rafael Praxedes
 */
@Component(
	immediate = true,
	property = "indexer.class.name=com.liferay.portal.security.audit.storage.model.AuditEvent",
	service = ModelPreFilterContributor.class
)
public class AuditEventModelPreFilterContributor
	implements ModelPreFilterContributor {

	@Override
	public void contribute(
		BooleanFilter booleanFilter, ModelSearchSettings modelSearchSettings,
		SearchContext searchContext) {

		_filterBySortableTerms(
			booleanFilter, searchContext, AuditField.EVENT_TYPE);
		_filterBySortableTerms(
			booleanFilter, searchContext, AuditField.SHORT_CLASS_NAME);
		_filterBySortableExactTerm(
			booleanFilter, searchContext, AuditField.CLASS_NAME);
		_filterBySortableExactTerm(
			booleanFilter, searchContext, AuditField.SESSION_ID);

		_filterByExactTerm(booleanFilter, searchContext, AuditField.CLASS_PK);

		_filterByLong(booleanFilter, searchContext, Field.USER_ID);
		_filterByInteger(booleanFilter, searchContext, AuditField.SERVER_PORT);

		_filterBySortableWildcard(
			booleanFilter, searchContext, Field.USER_NAME);
		_filterBySortableWildcard(
			booleanFilter, searchContext, AuditField.CLIENT_IP);
		_filterBySortableWildcard(
			booleanFilter, searchContext, AuditField.CLIENT_HOST);
		_filterBySortableWildcard(
			booleanFilter, searchContext, AuditField.SERVER_NAME);

		_filterByDateRange(booleanFilter, searchContext);
	}

	private void _filterByDateRange(
		BooleanFilter booleanFilter, SearchContext searchContext) {

		Date startDate = (Date)searchContext.getAttribute(
			AuditField.START_DATE);
		Date endDate = (Date)searchContext.getAttribute(AuditField.END_DATE);

		if ((startDate == null) && (endDate == null)) {
			return;
		}

		Format dateFormat = FastDateFormatFactoryUtil.getSimpleDateFormat(
			_INDEX_DATE_FORMAT_PATTERN);

		String startDateString =
			(startDate != null) ? dateFormat.format(startDate) : null;
		String endDateString =
			(endDate != null) ? dateFormat.format(endDate) : null;

		DateRangeTermFilter dateRangeTermFilter = new DateRangeTermFilter(
			Field.CREATE_DATE, true, true, startDateString, endDateString);

		booleanFilter.add(dateRangeTermFilter, BooleanClauseOccur.MUST);
	}

	private void _filterByExactTerm(
		BooleanFilter booleanFilter, SearchContext searchContext,
		String field) {

		String value = GetterUtil.getString(searchContext.getAttribute(field));

		if (Validator.isNotNull(value)) {
			booleanFilter.addRequiredTerm(field, value.trim());
		}
	}

	private void _filterByInteger(
		BooleanFilter booleanFilter, SearchContext searchContext,
		String field) {

		int value = GetterUtil.getInteger(searchContext.getAttribute(field));

		if (value > 0) {
			booleanFilter.addRequiredTerm(field, value);
		}
	}

	private void _filterByLong(
		BooleanFilter booleanFilter, SearchContext searchContext,
		String field) {

		long value = GetterUtil.getLong(searchContext.getAttribute(field));

		if (value > 0) {
			booleanFilter.addRequiredTerm(field, value);
		}
	}

	private void _filterBySortableExactTerm(
		BooleanFilter booleanFilter, SearchContext searchContext,
		String field) {

		String value = GetterUtil.getString(searchContext.getAttribute(field));

		if (Validator.isNotNull(value)) {
			String sortableField = Field.getSortableFieldName(
				field + "_String");

			booleanFilter.addRequiredTerm(
				sortableField, StringUtil.toLowerCase(value.trim()));
		}
	}

	private void _filterBySortableTerms(
		BooleanFilter booleanFilter, SearchContext searchContext,
		String field) {

		Object attribute = searchContext.getAttribute(field);

		if (attribute == null) {
			return;
		}

		String[] values = null;

		if (attribute instanceof String[]) {
			values = (String[])attribute;
		}
		else {
			String value = GetterUtil.getString(attribute);

			value = value.trim();

			if (Validator.isNotNull(value)) {
				values = StringUtil.split(value);
			}
		}

		if (ArrayUtil.isEmpty(values)) {
			return;
		}

		String sortableField = Field.getSortableFieldName(field + "_String");

		TermsFilter termsFilter = new TermsFilter(sortableField);

		boolean added = false;

		for (String value : values) {
			if (Validator.isNotNull(value)) {
				termsFilter.addValue(StringUtil.toLowerCase(value.trim()));
				added = true;
			}
		}

		if (added) {
			booleanFilter.add(termsFilter, BooleanClauseOccur.MUST);
		}
	}

	private void _filterBySortableWildcard(
		BooleanFilter booleanFilter, SearchContext searchContext,
		String field) {

		String value = GetterUtil.getString(searchContext.getAttribute(field));

		if (Validator.isNull(value)) {
			return;
		}

		String sortableField = Field.getSortableFieldName(field + "_String");

		WildcardQueryImpl wildcardQueryImpl = new WildcardQueryImpl(
			sortableField,
			StringPool.STAR + StringUtil.toLowerCase(value.trim()) +
				StringPool.STAR);

		booleanFilter.add(
			new QueryFilter(wildcardQueryImpl), BooleanClauseOccur.MUST);
	}

	private static final String _INDEX_DATE_FORMAT_PATTERN = "yyyyMMddHHmmss";

}