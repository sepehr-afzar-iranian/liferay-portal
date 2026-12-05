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

import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import {ClayDropDownWithItems} from '@clayui/drop-down';
import {ClayInput} from '@clayui/form';
import ClayIcon from '@clayui/icon';
import ClayLabel from '@clayui/label';
import ClayManagementToolbar, {
	ClayResultsBar,
} from '@clayui/management-toolbar';
import React from 'react';

import {FILTER_LABELS, SORT_OPTIONS, formatCount} from './constants';

export default function AuditToolbar({
	activeFilterCount,
	facets,
	filterToggleRef,
	filters,
	keywords,
	loading,
	onClearAll,
	onFilterChange,
	onKeywordsChange,
	onRefresh,
	onRemoveFilter,
	onSortColChange,
	onSortTypeToggle,
	onToggleFilterPanel,
	orderByCol,
	orderByType,
	showFilterPanel,
	spritemap,
	totalCount,
}) {
	const eventTypeItems = [
		{
			active: !filters.eventType,
			label: Liferay.Language.get('all-event-types'),
			onClick: () => onFilterChange('eventType', ''),
		},
		...(facets.eventTypes || []).map((item) => ({
			active: filters.eventType === item.value,
			label: `${item.value} (${formatCount(item.count)})`,
			onClick: () => onFilterChange('eventType', item.value),
		})),
	];

	const resourceNameItems = [
		{
			active: !filters.className,
			label: Liferay.Language.get('all-resources'),
			onClick: () => onFilterChange('className', ''),
		},
		...(facets.resourceNames || []).map((item) => ({
			active: filters.className === item.value,
			label: `${item.value} (${formatCount(item.count)})`,
			onClick: () => onFilterChange('className', item.value),
		})),
	];

	const sortItems = SORT_OPTIONS.map((option) => ({
		active: orderByCol === option.value,
		label: option.label,
		onClick: () => onSortColChange(option.value),
	}));

	const currentSortLabel =
		(SORT_OPTIONS.find((option) => option.value === orderByCol) || {})
			.label || Liferay.Language.get('create-date');

	const activeEntries = Object.entries(filters).filter(
		([, value]) => value && String(value).trim() !== ''
	);

	const hasActiveCriteria =
		Boolean(keywords && keywords.trim()) || activeEntries.length > 0;

	return (
		<>
			<ClayManagementToolbar>
				<ClayManagementToolbar.ItemList>
					<ClayDropDownWithItems
						items={eventTypeItems}
						spritemap={spritemap}
						trigger={
							<ClayButton
								className="nav-link"
								displayType="unstyled"
							>
								<span className="navbar-breakpoint-down-d-none">
									<span className="navbar-text-truncate">
										{filters.eventType ||
											Liferay.Language.get('event-type')}
									</span>

									<ClayIcon
										className="inline-item inline-item-after"
										spritemap={spritemap}
										symbol="caret-bottom"
									/>
								</span>
							</ClayButton>
						}
					/>

					<ClayDropDownWithItems
						items={resourceNameItems}
						spritemap={spritemap}
						trigger={
							<ClayButton
								className="nav-link"
								displayType="unstyled"
							>
								<span className="navbar-breakpoint-down-d-none">
									<span className="navbar-text-truncate">
										{filters.className ||
											Liferay.Language.get(
												'resource-name'
											)}
									</span>

									<ClayIcon
										className="inline-item inline-item-after"
										spritemap={spritemap}
										symbol="caret-bottom"
									/>
								</span>
							</ClayButton>
						}
					/>

					<ClayDropDownWithItems
						items={sortItems}
						spritemap={spritemap}
						trigger={
							<ClayButton
								className="nav-link"
								displayType="unstyled"
							>
								<span className="navbar-breakpoint-down-d-none">
									<span className="navbar-text-truncate">
										{`${Liferay.Language.get(
											'sort-by'
										)}: ${currentSortLabel}`}
									</span>

									<ClayIcon
										className="inline-item inline-item-after"
										spritemap={spritemap}
										symbol="caret-bottom"
									/>
								</span>
							</ClayButton>
						}
					/>

					<ClayManagementToolbar.Item>
						<ClayButtonWithIcon
							aria-label={
								orderByType === 'asc'
									? Liferay.Language.get('ascending')
									: Liferay.Language.get('descending')
							}
							className="nav-link nav-link-monospaced"
							displayType="unstyled"
							onClick={onSortTypeToggle}
							spritemap={spritemap}
							symbol={
								orderByType === 'asc'
									? 'order-list-up'
									: 'order-list-down'
							}
							title={
								orderByType === 'asc'
									? Liferay.Language.get('ascending')
									: Liferay.Language.get('descending')
							}
						/>
					</ClayManagementToolbar.Item>
				</ClayManagementToolbar.ItemList>

				<ClayManagementToolbar.Search
					onSubmit={(event) => {
						event.preventDefault();
					}}
				>
					<ClayInput.Group>
						<ClayInput.GroupItem>
							<ClayInput
								aria-label={Liferay.Language.get('search')}
								className="form-control input-group-inset input-group-inset-after"
								onChange={(event) =>
									onKeywordsChange(event.target.value)
								}
								placeholder={Liferay.Language.get(
									'search-audit-events'
								)}
								type="text"
								value={keywords}
							/>

							<ClayInput.GroupInsetItem after tag="span">
								{keywords ? (
									<ClayButtonWithIcon
										aria-label={Liferay.Language.get(
											'clear'
										)}
										displayType="unstyled"
										onClick={() => onKeywordsChange('')}
										spritemap={spritemap}
										symbol="times"
										type="button"
									/>
								) : (
									<ClayButtonWithIcon
										aria-label={Liferay.Language.get(
											'search'
										)}
										displayType="unstyled"
										spritemap={spritemap}
										symbol="search"
										type="submit"
									/>
								)}
							</ClayInput.GroupInsetItem>
						</ClayInput.GroupItem>
					</ClayInput.Group>
				</ClayManagementToolbar.Search>

				<ClayManagementToolbar.ItemList>
					<ClayManagementToolbar.Item>
						<span ref={filterToggleRef}>
							<ClayButton
								className="nav-btn"
								displayType={
									showFilterPanel ? 'primary' : 'secondary'
								}
								onClick={onToggleFilterPanel}
								small
							>
								<span className="inline-item inline-item-before">
									<ClayIcon
										spritemap={spritemap}
										symbol="filter"
									/>
								</span>

								{Liferay.Language.get('filters')}

								{activeFilterCount > 0 && (
									<span
										className={`audit-filter-count${
											showFilterPanel
												? ' audit-filter-count-inverse'
												: ''
										}`}
									>
										{formatCount(activeFilterCount)}
									</span>
								)}
							</ClayButton>
						</span>
					</ClayManagementToolbar.Item>

					<ClayManagementToolbar.Item>
						<ClayButtonWithIcon
							aria-label={Liferay.Language.get('refresh')}
							className="nav-link nav-link-monospaced"
							disabled={loading}
							displayType="unstyled"
							onClick={onRefresh}
							spritemap={spritemap}
							symbol="reload"
							title={Liferay.Language.get('refresh')}
						/>
					</ClayManagementToolbar.Item>
				</ClayManagementToolbar.ItemList>
			</ClayManagementToolbar>

			{hasActiveCriteria && (
				<ClayResultsBar>
					<ClayResultsBar.Item>
						<span className="audit-results-count component-text text-truncate-inline">
							<span className="text-truncate">
								{`${formatCount(totalCount)} ${
									totalCount === 1
										? Liferay.Language.get('result')
										: Liferay.Language.get('results')
								}`}
							</span>
						</span>
					</ClayResultsBar.Item>

					<ClayResultsBar.Item expand>
						<div className="audit-results-bar-chips">
							{keywords && keywords.trim() && (
								<ClayLabel
									closeButtonProps={{
										onClick: () => onKeywordsChange(''),
									}}
									displayType="info"
									spritemap={spritemap}
								>
									{`${Liferay.Language.get(
										'search'
									)}: ${keywords.trim()}`}
								</ClayLabel>
							)}

							{activeEntries.map(([key, value]) => (
								<ClayLabel
									closeButtonProps={{
										onClick: () => onRemoveFilter(key),
									}}
									displayType="secondary"
									key={key}
									spritemap={spritemap}
								>
									{`${FILTER_LABELS[key] || key}: ${value}`}
								</ClayLabel>
							))}
						</div>
					</ClayResultsBar.Item>

					<ClayResultsBar.Item>
						<ClayButton
							className="component-link tbar-link"
							displayType="unstyled"
							onClick={onClearAll}
						>
							{Liferay.Language.get('clear-all')}
						</ClayButton>
					</ClayResultsBar.Item>
				</ClayResultsBar>
			)}
		</>
	);
}
