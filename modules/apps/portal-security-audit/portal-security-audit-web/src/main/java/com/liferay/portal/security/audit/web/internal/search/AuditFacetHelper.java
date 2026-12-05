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

package com.liferay.portal.security.audit.web.internal.search;

import com.liferay.portal.kernel.dao.orm.DynamicQuery;
import com.liferay.portal.kernel.dao.orm.ProjectionFactoryUtil;
import com.liferay.portal.kernel.dao.orm.ProjectionList;
import com.liferay.portal.kernel.dao.orm.Property;
import com.liferay.portal.kernel.dao.orm.PropertyFactoryUtil;
import com.liferay.portal.kernel.json.JSONArray;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.util.GetterUtil;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.search.aggregation.AggregationResult;
import com.liferay.portal.search.aggregation.Aggregations;
import com.liferay.portal.search.aggregation.bucket.Bucket;
import com.liferay.portal.search.aggregation.bucket.TermsAggregation;
import com.liferay.portal.search.aggregation.bucket.TermsAggregationResult;
import com.liferay.portal.search.searcher.SearchRequestBuilder;
import com.liferay.portal.search.searcher.SearchRequestBuilderFactory;
import com.liferay.portal.search.searcher.SearchResponse;
import com.liferay.portal.search.searcher.Searcher;
import com.liferay.portal.security.audit.storage.model.AuditEvent;
import com.liferay.portal.security.audit.storage.service.AuditEventLocalService;
import com.liferay.portal.security.audit.web.internal.portlet.AuditField;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Liferay
 */
@Component(immediate = true, service = AuditFacetHelper.class)
public class AuditFacetHelper {

	public JSONObject getFacetsJSONObject(long companyId) {
		Map<String, List<Map<String, Object>>> facetsMap = _getFacets(
			companyId);

		JSONArray eventTypesJSONArray = JSONFactoryUtil.createJSONArray();

		for (Map<String, Object> item : facetsMap.get("eventTypes")) {
			eventTypesJSONArray.put(
				JSONUtil.put(
					"count", item.get("count")
				).put(
					"value", item.get("value")
				));
		}ccc

		JSONArray resourceNamesJSONArray = JSONFactoryUtil.createJSONArray();

		for (Map<String, Object> item : facetsMap.get("resourceNames")) {
			resourceNamesJSONArray.put(
				JSONUtil.put(
					"count", item.get("count")
				).put(
					"value", item.get("value")
				));
		}

		return JSONUtil.put(
			"eventTypes", eventTypesJSONArray
		).put(
			"resourceNames", resourceNamesJSONArray
		);
	}

	public Map<String, Object> getFacetsMap(long companyId) {
		Map<String, List<Map<String, Object>>> facets = _getFacets(companyId);

		Map<String, Object> result = new HashMap<>();

		result.put("eventTypes", facets.get("eventTypes"));
		result.put("resourceNames", facets.get("resourceNames"));

		return result;
	}

	private Map<String, List<Map<String, Object>>> _getFacets(long companyId) {
		List<Map<String, Object>> eventTypes = new ArrayList<>();
		List<Map<String, Object>> resourceNames = new ArrayList<>();

		_populateFacetsFromSearch(companyId, eventTypes, resourceNames);

		if (eventTypes.isEmpty()) {
			_populateEventTypesFromDB(companyId, eventTypes);
		}

		if (resourceNames.isEmpty()) {
			_populateResourceNamesFromDB(companyId, resourceNames);
		}

		Map<String, List<Map<String, Object>>> result = new HashMap<>();

		result.put("eventTypes", eventTypes);
		result.put("resourceNames", resourceNames);

		return result;
	}

	private void _populateEventTypesFromDB(
		long companyId, List<Map<String, Object>> eventTypes) {

		try {
			DynamicQuery dynamicQuery = _auditEventLocalService.dynamicQuery();

			Property property = PropertyFactoryUtil.forName("companyId");

			dynamicQuery.add(property.eq(companyId));

			ProjectionList projectionList =
				ProjectionFactoryUtil.projectionList();

			projectionList.add(
				ProjectionFactoryUtil.groupProperty("eventType"));
			projectionList.add(ProjectionFactoryUtil.rowCount());

			dynamicQuery.setProjection(projectionList);

			List<Object[]> rows = _auditEventLocalService.dynamicQuery(
				dynamicQuery);

			for (Object[] row : rows) {
				String value = GetterUtil.getString(row[0]);
				long count = GetterUtil.getLong(row[1]);

				if (Validator.isNotNull(value)) {
					Map<String, Object> item = new HashMap<>();

					item.put("count", count);
					item.put("value", value);

					eventTypes.add(item);
				}
			}

			Comparator<Map<String, Object>> comparator =
				Comparator.comparingLong(
					(Map<String, Object> m) -> GetterUtil.getLong(
						m.get("count")));

			eventTypes.sort(comparator.reversed());
		}
		catch (Exception exception) {
			if (_log.isWarnEnabled()) {
				_log.warn(
					"Unable to query event types from DB for company " +
						companyId,
					exception);
			}
		}
	}

	private void _populateFacetList(
		AggregationResult aggregationResult, List<Map<String, Object>> list) {

		if (!(aggregationResult instanceof TermsAggregationResult)) {
			return;
		}

		TermsAggregationResult termsAggregationResult =
			(TermsAggregationResult)aggregationResult;

		for (Bucket bucket : termsAggregationResult.getBuckets()) {
			if (Validator.isNotNull(bucket.getKey())) {
				Map<String, Object> item = new HashMap<>();

				item.put("count", bucket.getDocCount());
				item.put("value", bucket.getKey());

				list.add(item);
			}
		}
	}

	private void _populateFacetsFromSearch(
		long companyId, List<Map<String, Object>> eventTypes,
		List<Map<String, Object>> resourceNames) {

		try {
			SearchRequestBuilder searchRequestBuilder =
				_searchRequestBuilderFactory.builder();

			TermsAggregation eventTypesAggregation = _aggregations.terms(
				_AGG_EVENT_TYPES, AuditField.EVENT_TYPE + ".keyword");

			eventTypesAggregation.setSize(_MAX_FACET_BUCKETS);

			TermsAggregation resourceNamesAggregation = _aggregations.terms(
				_AGG_RESOURCE_NAMES, AuditField.SHORT_CLASS_NAME + ".keyword");

			resourceNamesAggregation.setSize(_MAX_FACET_BUCKETS);

			searchRequestBuilder.addAggregation(
				eventTypesAggregation
			).addAggregation(
				resourceNamesAggregation
			).emptySearchEnabled(
				true
			).entryClassNames(
				AuditEvent.class.getName()
			).from(
				0
			).highlightEnabled(
				false
			).size(
				0
			).withSearchContext(
				searchContext -> searchContext.setCompanyId(companyId)
			);

			SearchResponse searchResponse = _searcher.search(
				searchRequestBuilder.build());

			_populateFacetList(
				searchResponse.getAggregationResult(_AGG_EVENT_TYPES),
				eventTypes);
			_populateFacetList(
				searchResponse.getAggregationResult(_AGG_RESOURCE_NAMES),
				resourceNames);
		}
		catch (Exception exception) {
			if (_log.isDebugEnabled()) {
				_log.debug(
					"Unable to fetch audit facets from search index for " +
						"company " + companyId,
					exception);
			}
		}
	}

	private void _populateResourceNamesFromDB(
		long companyId, List<Map<String, Object>> resourceNames) {

		try {
			DynamicQuery dynamicQuery = _auditEventLocalService.dynamicQuery();

			Property property = PropertyFactoryUtil.forName("companyId");

			dynamicQuery.add(property.eq(companyId));

			ProjectionList projectionList =
				ProjectionFactoryUtil.projectionList();

			projectionList.add(
				ProjectionFactoryUtil.groupProperty("className"));
			projectionList.add(ProjectionFactoryUtil.rowCount());

			dynamicQuery.setProjection(projectionList);

			List<Object[]> rows = _auditEventLocalService.dynamicQuery(
				dynamicQuery);

			Map<String, Long> countsByShortName = new LinkedHashMap<>();

			for (Object[] row : rows) {
				String fullClassName = GetterUtil.getString(row[0]);
				long count = GetterUtil.getLong(row[1]);

				if (Validator.isNotNull(fullClassName)) {
					String shortName = fullClassName.substring(
						fullClassName.lastIndexOf('.') + 1);

					countsByShortName.merge(shortName, count, Long::sum);
				}
			}

			for (Map.Entry<String, Long> entry : countsByShortName.entrySet()) {
				Map<String, Object> item = new HashMap<>();

				item.put("count", entry.getValue());
				item.put("value", entry.getKey());

				resourceNames.add(item);
			}

			Comparator<Map<String, Object>> comparator =
				Comparator.comparingLong(
					(Map<String, Object> m) -> GetterUtil.getLong(
						m.get("count")));

			resourceNames.sort(comparator.reversed());
		}
		catch (Exception exception) {
			if (_log.isWarnEnabled()) {
				_log.warn(
					"Unable to query resource names from DB for company " +
						companyId,
					exception);
			}
		}
	}

	private static final String _AGG_EVENT_TYPES = "audit_event_types";

	private static final String _AGG_RESOURCE_NAMES = "audit_resource_names";

	private static final int _MAX_FACET_BUCKETS = 200;

	private static final Log _log = LogFactoryUtil.getLog(
		AuditFacetHelper.class);

	@Reference
	private Aggregations _aggregations;

	@Reference
	private AuditEventLocalService _auditEventLocalService;

	@Reference
	private Searcher _searcher;

	@Reference
	private SearchRequestBuilderFactory _searchRequestBuilderFactory;

}