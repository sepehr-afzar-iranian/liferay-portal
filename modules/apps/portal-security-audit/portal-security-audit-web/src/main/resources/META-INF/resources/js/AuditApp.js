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

import ClayAlert from '@clayui/alert';
import {ClayPaginationBarWithBasicItems} from '@clayui/pagination-bar';
import {createResourceURL, fetch} from 'frontend-js-web';
import React, {useCallback, useEffect, useRef, useState} from 'react';

import AuditEventDetailModal from './AuditEventDetailModal';
import AuditFilterPanel from './AuditFilterPanel';
import AuditTable from './AuditTable';
import AuditToolbar from './AuditToolbar';
import {DELTA_OPTIONS, INITIAL_FILTERS} from './constants';

export default function AuditApp({
	getAuditEventURL,
	getAuditEventsURL,
	initialFacets,
	namespace,
	spritemap,
}) {
	const [keywords, setKeywords] = useState('');
	const [debouncedKeywords, setDebouncedKeywords] = useState('');
	const [filters, setFilters] = useState(INITIAL_FILTERS);
	const [orderByCol, setOrderByCol] = useState('createDate');
	const [orderByType, setOrderByType] = useState('desc');
	const [page, setPage] = useState(1);
	const [delta, setDelta] = useState(20);

	const [items, setItems] = useState([]);
	const [totalCount, setTotalCount] = useState(0);
	const [facets, setFacets] = useState(
		initialFacets || {eventTypes: [], resourceNames: []}
	);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const [showFilterPanel, setShowFilterPanel] = useState(false);
	const [selectedEvent, setSelectedEvent] = useState(null);

	const requestCounterRef = useRef(0);
	const filterPanelRef = useRef(null);
	const filterToggleRef = useRef(null);

	useEffect(() => {
		if (!showFilterPanel) {
			return;
		}

		const handleMouseDown = (event) => {
			if (
				filterPanelRef.current &&
				filterPanelRef.current.contains(event.target)
			) {
				return;
			}

			if (
				filterToggleRef.current &&
				filterToggleRef.current.contains(event.target)
			) {
				return;
			}

			setShowFilterPanel(false);
		};

		const handleKeyDown = (event) => {
			if (event.key === 'Escape') {
				setShowFilterPanel(false);
			}
		};

		document.addEventListener('mousedown', handleMouseDown);
		document.addEventListener('keydown', handleKeyDown);

		return () => {
			document.removeEventListener('mousedown', handleMouseDown);
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, [showFilterPanel]);

	useEffect(() => {
		const timer = setTimeout(() => {
			setDebouncedKeywords(keywords);
			setPage(1);
		}, 300);

		return () => clearTimeout(timer);
	}, [keywords]);

	const loadEvents = useCallback(
		(includeFacets = false) => {
			const requestId = ++requestCounterRef.current;

			setLoading(true);
			setError(null);

			const params = {
				delta,
				includeFacets,
				keywords: debouncedKeywords,
				orderByCol,
				orderByType,
				page,
				...filters,
			};

			const url = createResourceURL(getAuditEventsURL, params);

			fetch(url.toString())
				.then((response) => {
					if (!response.ok) {
						throw new Error(`HTTP ${response.status}`);
					}

					return response.json();
				})
				.then((data) => {
					if (requestId !== requestCounterRef.current) {
						return;
					}

					setItems(data.items || []);
					setTotalCount(data.totalCount || 0);

					if (data.facets) {
						setFacets(data.facets);
					}
				})
				.catch(() => {
					if (requestId === requestCounterRef.current) {
						setError(
							Liferay.Language.get('failed-to-load-audit-events')
						);
					}
				})
				.finally(() => {
					if (requestId === requestCounterRef.current) {
						setLoading(false);
					}
				});
		},
		[
			debouncedKeywords,
			delta,
			filters,
			getAuditEventsURL,
			orderByCol,
			orderByType,
			page,
		]
	);

	useEffect(() => {
		loadEvents(false);
	}, [loadEvents]);

	const activeFilterCount = Object.values(filters).filter(
		(value) => value && String(value).trim() !== ''
	).length;

	const hasActiveCriteria =
		Boolean(debouncedKeywords && debouncedKeywords.trim()) ||
		activeFilterCount > 0;

	const handleFilterChange = (field, value) => {
		setFilters((prev) => ({
			...prev,
			[field]: value,
		}));
		setPage(1);
	};

	const handleApplyFilters = (nextFilters) => {
		setFilters(nextFilters);
		setPage(1);
		setShowFilterPanel(false);
	};

	const handleRemoveFilter = (field) => {
		setFilters((prev) => ({
			...prev,
			[field]: '',
		}));
		setPage(1);
	};

	const handleClearAll = () => {
		setKeywords('');
		setDebouncedKeywords('');
		setFilters(INITIAL_FILTERS);
		setPage(1);
	};

	const handleSort = (col) => {
		if (col === orderByCol) {
			setOrderByType((prev) => (prev === 'asc' ? 'desc' : 'asc'));
		}
		else {
			setOrderByCol(col);
			setOrderByType('desc');
		}

		setPage(1);
	};

	const handleSortColChange = (col) => {
		setOrderByCol(col);
		setPage(1);
	};

	const handleSortTypeToggle = () => {
		setOrderByType((prev) => (prev === 'asc' ? 'desc' : 'asc'));
		setPage(1);
	};

	const handleDeltaChange = (nextDelta) => {
		setDelta(nextDelta);
		setPage(1);
	};

	return (
		<div className="audit-app">
			<AuditToolbar
				activeFilterCount={activeFilterCount}
				facets={facets}
				filterToggleRef={filterToggleRef}
				filters={filters}
				keywords={keywords}
				loading={loading}
				onClearAll={handleClearAll}
				onFilterChange={handleFilterChange}
				onKeywordsChange={setKeywords}
				onRefresh={() => loadEvents(true)}
				onRemoveFilter={handleRemoveFilter}
				onSortColChange={handleSortColChange}
				onSortTypeToggle={handleSortTypeToggle}
				onToggleFilterPanel={() => setShowFilterPanel((prev) => !prev)}
				orderByCol={orderByCol}
				orderByType={orderByType}
				showFilterPanel={showFilterPanel}
				spritemap={spritemap}
				totalCount={totalCount}
			/>

			<div className="container-fluid container-fluid-max-xl container-view">
				{showFilterPanel && (
					<div ref={filterPanelRef}>
						<AuditFilterPanel
							facets={facets}
							filters={filters}
							namespace={namespace}
							onApply={handleApplyFilters}
							onReset={handleClearAll}
						/>
					</div>
				)}

				{error && (
					<ClayAlert
						displayType="danger"
						onClose={() => setError(null)}
						spritemap={spritemap}
						title={Liferay.Language.get('error')}
					>
						{error}
					</ClayAlert>
				)}

				<div className="audit-table-card">
					<AuditTable
						hasActiveCriteria={hasActiveCriteria}
						items={items}
						loading={loading}
						onClearAll={handleClearAll}
						onSelectEvent={setSelectedEvent}
						onSort={handleSort}
						orderByCol={orderByCol}
						orderByType={orderByType}
						selectedEventId={
							selectedEvent ? selectedEvent.auditEventId : null
						}
						spritemap={spritemap}
					/>

					{totalCount > 0 && (
						<div className="audit-table-footer">
							<ClayPaginationBarWithBasicItems
								activeDelta={delta}
								activePage={page}
								deltas={DELTA_OPTIONS}
								ellipsisBuffer={3}
								onDeltaChange={handleDeltaChange}
								onPageChange={setPage}
								spritemap={spritemap}
								totalItems={totalCount}
							/>
						</div>
					)}
				</div>
			</div>

			{selectedEvent && (
				<AuditEventDetailModal
					eventSummary={selectedEvent}
					getAuditEventURL={getAuditEventURL}
					onClose={() => setSelectedEvent(null)}
					spritemap={spritemap}
				/>
			)}
		</div>
	);
}
