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

export const INITIAL_FILTERS = {
	className: '',
	classPK: '',
	clientHost: '',
	clientIP: '',
	endDate: '',
	eventType: '',
	serverName: '',
	serverPort: '',
	sessionID: '',
	startDate: '',
	userId: '',
	userName: '',
};

export const SORT_OPTIONS = [
	{
		label: Liferay.Language.get('create-date'),
		value: 'createDate',
	},
	{
		label: Liferay.Language.get('event-type'),
		value: 'eventType',
	},
	{
		label: Liferay.Language.get('resource-name'),
		value: 'shortClassName',
	},
	{
		label: Liferay.Language.get('user-name'),
		value: 'userName',
	},
	{
		label: Liferay.Language.get('user-id'),
		value: 'userId',
	},
	{
		label: Liferay.Language.get('client-ip'),
		value: 'clientIP',
	},
	{
		label: Liferay.Language.get('message'),
		value: 'message',
	},
];

export const DELTA_OPTIONS = [
	{label: 10},
	{label: 20},
	{label: 40},
	{label: 60},
	{label: 100},
];

export const FILTER_LABELS = {
	className: Liferay.Language.get('resource-name'),
	classPK: Liferay.Language.get('resource-id'),
	clientHost: Liferay.Language.get('client-host'),
	clientIP: Liferay.Language.get('client-ip'),
	endDate: Liferay.Language.get('end-date'),
	eventType: Liferay.Language.get('event-type'),
	serverName: Liferay.Language.get('server-name'),
	serverPort: Liferay.Language.get('server-port'),
	sessionID: Liferay.Language.get('session-id'),
	startDate: Liferay.Language.get('start-date'),
	userId: Liferay.Language.get('user-id'),
	userName: Liferay.Language.get('user-name'),
};

export function getEventTypeSeverity(eventType) {
	if (!eventType) {
		return 'neutral';
	}

	const upper = eventType.toUpperCase();

	if (
		upper.includes('DELETE') ||
		upper.includes('FAIL') ||
		upper.includes('REMOVE') ||
		upper.includes('DENY')
	) {
		return 'danger';
	}

	if (
		upper.includes('ADD') ||
		upper.includes('CREATE') ||
		upper.includes('LOGIN')
	) {
		return 'success';
	}

	if (
		upper.includes('UPDATE') ||
		upper.includes('EDIT') ||
		upper.includes('IMPERSONATE') ||
		upper.includes('ASSIGN')
	) {
		return 'warning';
	}

	return 'neutral';
}

export function getEventTypeDisplayType(eventType) {
	const severity = getEventTypeSeverity(eventType);

	return severity === 'neutral' ? 'secondary' : severity;
}

export function formatCount(value) {
	if (value === null || value === undefined || value === '') {
		return '0';
	}

	const numericValue = Number(value);

	if (Number.isNaN(numericValue)) {
		return '0';
	}

	return numericValue.toLocaleString();
}

export function formatLocalDateTimeInput(date) {
	const pad = (num) => String(num).padStart(2, '0');

	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
		date.getDate()
	)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
