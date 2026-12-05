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

import ClayButton from '@clayui/button';
import ClayEmptyState from '@clayui/empty-state';
import ClayIcon from '@clayui/icon';
import ClayLoadingIndicator from '@clayui/loading-indicator';
import ClayTable from '@clayui/table';
import React from 'react';

import {getEventTypeSeverity} from './constants';

const COLUMNS = [
	{
		key: 'createDate',
		label: Liferay.Language.get('create-date'),
		sortable: true,
	},
	{
		key: 'eventType',
		label: Liferay.Language.get('event-type'),
		sortable: true,
	},
	{
		key: 'shortClassName',
		label: Liferay.Language.get('resource-name'),
		sortable: true,
	},
	{
		key: 'userName',
		label: Liferay.Language.get('user-name'),
		sortable: true,
	},
	{
		key: 'message',
		label: Liferay.Language.get('message'),
		sortable: true,
	},
	{
		key: 'clientIP',
		label: Liferay.Language.get('client-ip'),
		sortable: true,
	},
];

function formatEventTypeLabel(eventType, eventTypeLabel) {
	if (
		!eventTypeLabel ||
		eventTypeLabel === eventType ||
		eventTypeLabel.startsWith('action.')
	) {
		return null;
	}

	return eventTypeLabel;
}

export default function AuditTable({
	hasActiveCriteria,
	items,
	loading,
	onClearAll,
	onSelectEvent,
	onSort,
	orderByCol,
	orderByType,
	selectedEventId,
	spritemap,
}) {
	if (!loading && items.length === 0) {
		return (
			<div className="audit-empty-state">
				<ClayEmptyState
					description={Liferay.Language.get(
						'no-audit-events-match-your-criteria'
					)}
					title={Liferay.Language.get('no-audit-events-found')}
				>
					{hasActiveCriteria && (
						<ClayButton
							displayType="secondary"
							onClick={onClearAll}
						>
							{Liferay.Language.get('clear-all')}
						</ClayButton>
					)}
				</ClayEmptyState>
			</div>
		);
	}

	const handleRowKeyDown = (event, item) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onSelectEvent(item);
		}
	};

	return (
		<div className="audit-table-wrapper">
			{loading && (
				<div className="audit-table-loading-overlay">
					<ClayLoadingIndicator />
				</div>
			)}

			<ClayTable
				borderless
				className="audit-table"
				hover
				responsive={false}
			>
				<ClayTable.Head>
					<ClayTable.Row>
						{COLUMNS.map((column) => {
							const isActive = orderByCol === column.key;

							return (
								<ClayTable.Cell
									aria-sort={
										isActive
											? orderByType === 'asc'
												? 'ascending'
												: 'descending'
											: undefined
									}
									headingCell
									key={column.key}
								>
									{column.sortable ? (
										<button
											className={`audit-sortable-header${
												isActive ? ' is-active' : ''
											}`}
											onClick={() => onSort(column.key)}
											type="button"
										>
											<span>{column.label}</span>

											{isActive && (
												<ClayIcon
													className="audit-sort-icon"
													spritemap={spritemap}
													symbol={
														orderByType === 'asc'
															? 'order-arrow-up'
															: 'order-arrow-down'
													}
												/>
											)}
										</button>
									) : (
										column.label
									)}
								</ClayTable.Cell>
							);
						})}
					</ClayTable.Row>
				</ClayTable.Head>

				<ClayTable.Body>
					{items.map((item) => {
						const isSelected =
							selectedEventId === item.auditEventId;
						const readableAction = formatEventTypeLabel(
							item.eventType,
							item.eventTypeLabel
						);
						const severity = getEventTypeSeverity(item.eventType);

						return (
							<ClayTable.Row
								aria-selected={isSelected}
								className={`audit-table-row${
									isSelected ? ' is-selected' : ''
								}`}
								key={item.auditEventId}
								onClick={() => onSelectEvent(item)}
								onKeyDown={(event) =>
									handleRowKeyDown(event, item)
								}
								tabIndex={0}
							>
								<ClayTable.Cell className="text-nowrap">
									<span className="audit-tabular">
										{item.createDate}
									</span>

									<span className="audit-monospace audit-subtext">
										{`#${item.auditEventId}`}
									</span>
								</ClayTable.Cell>

								<ClayTable.Cell className="text-nowrap">
									<span
										className={`audit-event-badge audit-event-badge--${severity}`}
									>
										<span
											aria-hidden="true"
											className="audit-status-dot"
										/>

										<span className="audit-event-type-code">
											{item.eventType}
										</span>
									</span>

									{readableAction && (
										<span className="audit-subtext">
											{readableAction}
										</span>
									)}
								</ClayTable.Cell>

								<ClayTable.Cell
									className="text-nowrap"
									title={item.className}
								>
									<span className="audit-primary-value">
										{item.shortClassName || '—'}
									</span>

									{item.classPK && (
										<span className="audit-monospace audit-subtext">
											{`#${item.classPK}`}
										</span>
									)}
								</ClayTable.Cell>

								<ClayTable.Cell className="text-nowrap">
									<span className="audit-primary-value">
										{item.userName || '—'}
									</span>

									<span className="audit-monospace audit-subtext">
										{`#${item.userId}`}
									</span>
								</ClayTable.Cell>

								<ClayTable.Cell>
									<div
										className="audit-message-cell"
										title={item.message}
									>
										{item.message || '—'}
									</div>

									{item.hasAdditionalInfo && (
										<span className="audit-meta-cue audit-subtext">
											{Liferay.Language.get(
												'additional-information'
											)}
										</span>
									)}
								</ClayTable.Cell>

								<ClayTable.Cell className="audit-monospace text-nowrap">
									<span>{item.clientIP || '—'}</span>

									{item.clientHost &&
										item.clientHost !== item.clientIP && (
											<span className="audit-subtext">
												{item.clientHost}
											</span>
										)}
								</ClayTable.Cell>
							</ClayTable.Row>
						);
					})}
				</ClayTable.Body>
			</ClayTable>
		</div>
	);
}
