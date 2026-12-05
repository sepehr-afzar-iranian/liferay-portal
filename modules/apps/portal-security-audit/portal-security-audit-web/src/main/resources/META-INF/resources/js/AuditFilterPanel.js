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
import ClayForm, {ClayInput, ClaySelect} from '@clayui/form';
import React, {useEffect, useState} from 'react';

import {
	INITIAL_FILTERS,
	formatCount,
	formatLocalDateTimeInput,
} from './constants';

const DATE_PRESETS = [
	{hours: 1, label: Liferay.Language.get('last-1-hour')},
	{hours: 24, label: Liferay.Language.get('last-24-hours')},
	{hours: 24 * 7, label: Liferay.Language.get('last-7-days')},
	{hours: 24 * 30, label: Liferay.Language.get('last-30-days')},
];

function getMatchingPresetHours(startDate, endDate) {
	if (!startDate || !endDate) {
		return null;
	}

	const startMs = Date.parse(startDate);
	const endMs = Date.parse(endDate);

	if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
		return null;
	}

	const diffHours = (endMs - startMs) / (60 * 60 * 1000);
	const match = DATE_PRESETS.find(
		(preset) => Math.abs(diffHours - preset.hours) < 0.05
	);

	return match ? match.hours : null;
}

export default function AuditFilterPanel({
	facets,
	filters,
	namespace,
	onApply,
	onReset,
}) {
	const [draft, setDraft] = useState(filters);

	useEffect(() => {
		setDraft(filters);
	}, [filters]);

	const activePresetHours = getMatchingPresetHours(
		draft.startDate,
		draft.endDate
	);

	const handleChange = (field, value) => {
		setDraft((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	const applyDatePreset = (hours) => {
		const now = new Date();
		const start = new Date(now.getTime() - hours * 60 * 60 * 1000);

		const updated = {
			...draft,
			endDate: formatLocalDateTimeInput(now),
			startDate: formatLocalDateTimeInput(start),
		};

		setDraft(updated);
		onApply(updated);
	};

	const handleSubmit = (event) => {
		event.preventDefault();
		onApply(draft);
	};

	const handleReset = () => {
		setDraft(INITIAL_FILTERS);
		onReset();
	};

	return (
		<div className="audit-filter-panel">
			<ClayForm onSubmit={handleSubmit}>
				<div className="audit-filter-header">
					<div className="audit-date-presets">
						<span className="audit-date-presets-label">
							{Liferay.Language.get('date-range')}
						</span>

						<div className="audit-date-presets-buttons">
							{DATE_PRESETS.map((preset) => {
								const isActive =
									activePresetHours === preset.hours;

								return (
									<ClayButton
										aria-pressed={isActive}
										className={`audit-preset-btn${
											isActive ? ' active' : ''
										}`}
										displayType="secondary"
										key={preset.hours}
										onClick={() =>
											applyDatePreset(preset.hours)
										}
										small
										type="button"
									>
										{preset.label}
									</ClayButton>
								);
							})}
						</div>
					</div>

					<div className="audit-filter-actions">
						<ClayButton
							displayType="secondary"
							onClick={handleReset}
							small
							type="button"
						>
							{Liferay.Language.get('clear-all')}
						</ClayButton>

						<ClayButton displayType="primary" small type="submit">
							{Liferay.Language.get('apply-filters')}
						</ClayButton>
					</div>
				</div>

				<div className="audit-filter-row row">
					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}eventType`}>
								{Liferay.Language.get('event-type')}
							</label>

							<ClaySelect
								id={`${namespace}eventType`}
								onChange={(event) =>
									handleChange(
										'eventType',
										event.target.value
									)
								}
								sizing="sm"
								value={draft.eventType}
							>
								<ClaySelect.Option
									label={Liferay.Language.get(
										'all-event-types'
									)}
									value=""
								/>

								{(facets.eventTypes || []).map((item) => (
									<ClaySelect.Option
										key={item.value}
										label={`${item.value} (${formatCount(
											item.count
										)})`}
										value={item.value}
									/>
								))}
							</ClaySelect>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}className`}>
								{Liferay.Language.get('resource-name')}
							</label>

							<ClaySelect
								id={`${namespace}className`}
								onChange={(event) =>
									handleChange(
										'className',
										event.target.value
									)
								}
								sizing="sm"
								value={draft.className}
							>
								<ClaySelect.Option
									label={Liferay.Language.get(
										'all-resources'
									)}
									value=""
								/>

								{(facets.resourceNames || []).map((item) => (
									<ClaySelect.Option
										key={item.value}
										label={`${item.value} (${formatCount(
											item.count
										)})`}
										value={item.value}
									/>
								))}
							</ClaySelect>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}startDate`}>
								{Liferay.Language.get('start-date')}
							</label>

							<ClayInput
								id={`${namespace}startDate`}
								onChange={(event) =>
									handleChange(
										'startDate',
										event.target.value
									)
								}
								sizing="sm"
								type="datetime-local"
								value={draft.startDate}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}endDate`}>
								{Liferay.Language.get('end-date')}
							</label>

							<ClayInput
								id={`${namespace}endDate`}
								onChange={(event) =>
									handleChange('endDate', event.target.value)
								}
								sizing="sm"
								type="datetime-local"
								value={draft.endDate}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}userName`}>
								{Liferay.Language.get('user-name')}
							</label>

							<ClayInput
								id={`${namespace}userName`}
								onChange={(event) =>
									handleChange('userName', event.target.value)
								}
								sizing="sm"
								type="text"
								value={draft.userName}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}userId`}>
								{Liferay.Language.get('user-id')}
							</label>

							<ClayInput
								id={`${namespace}userId`}
								onChange={(event) =>
									handleChange('userId', event.target.value)
								}
								sizing="sm"
								type="text"
								value={draft.userId}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}classPK`}>
								{Liferay.Language.get('resource-id')}
							</label>

							<ClayInput
								id={`${namespace}classPK`}
								onChange={(event) =>
									handleChange('classPK', event.target.value)
								}
								sizing="sm"
								type="text"
								value={draft.classPK}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}sessionID`}>
								{Liferay.Language.get('session-id')}
							</label>

							<ClayInput
								id={`${namespace}sessionID`}
								onChange={(event) =>
									handleChange(
										'sessionID',
										event.target.value
									)
								}
								sizing="sm"
								type="text"
								value={draft.sessionID}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}clientIP`}>
								{Liferay.Language.get('client-ip')}
							</label>

							<ClayInput
								id={`${namespace}clientIP`}
								onChange={(event) =>
									handleChange('clientIP', event.target.value)
								}
								sizing="sm"
								type="text"
								value={draft.clientIP}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}clientHost`}>
								{Liferay.Language.get('client-host')}
							</label>

							<ClayInput
								id={`${namespace}clientHost`}
								onChange={(event) =>
									handleChange(
										'clientHost',
										event.target.value
									)
								}
								sizing="sm"
								type="text"
								value={draft.clientHost}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}serverName`}>
								{Liferay.Language.get('server-name')}
							</label>

							<ClayInput
								id={`${namespace}serverName`}
								onChange={(event) =>
									handleChange(
										'serverName',
										event.target.value
									)
								}
								sizing="sm"
								type="text"
								value={draft.serverName}
							/>
						</ClayForm.Group>
					</div>

					<div className="col-lg-3 col-md-4 col-sm-6">
						<ClayForm.Group className="audit-filter-field">
							<label htmlFor={`${namespace}serverPort`}>
								{Liferay.Language.get('server-port')}
							</label>

							<ClayInput
								id={`${namespace}serverPort`}
								onChange={(event) =>
									handleChange(
										'serverPort',
										event.target.value
									)
								}
								sizing="sm"
								type="text"
								value={draft.serverPort}
							/>
						</ClayForm.Group>
					</div>
				</div>
			</ClayForm>
		</div>
	);
}
