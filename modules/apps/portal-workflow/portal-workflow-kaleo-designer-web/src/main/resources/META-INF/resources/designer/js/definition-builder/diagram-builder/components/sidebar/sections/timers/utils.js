/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {hasUser} from '../../../../util/lookup';
import {hasResourceAction} from '../utils';

const hasText = (value) =>
	[].concat(value || []).some((text) => String(text || '').trim());

// The schema wants a name for actions and notifications, and a role ID for a
// role. A reassignment to nobody in particular would go to the creator or be
// empty.

const isReassignmentFinished = {
	resourceActions: ({resourceAction}) => hasResourceAction(resourceAction),
	roleId: ({roleId}) => !!roleId,
	roleType: ({sectionData}) => !!sectionData?.some(({roleName}) => roleName),
	scriptedReassignment: ({script}) => hasText(script),
	user: ({sectionData}) => hasUser(sectionData),
};

const isActionFinished = (action) =>
	action.actionType === 'reassignments'
		? isReassignmentFinished[action.assignmentType]?.(action) ?? true
		: action.name !== undefined;

const isActionBlank = (action) =>
	action.actionType !== 'reassignments' &&
	!action.typeChanged &&
	!isActionFinished(action);

const isTimerBlank = ({description, duration, name, timerActions, ...timer}) =>
	!hasText(description) &&
	!hasText(name) &&
	!duration &&
	!('recurrenceScale' in timer) &&
	(timerActions || []).every(
		(action) =>
			action.actionType === 'timerActions' && isActionBlank(action)
	);

const isTimerFinished = ({
	duration,
	durationScale,
	name,
	recurrence,
	timerActions = [],
	...timer
}) =>
	hasText(name) &&
	!!duration &&
	!!durationScale &&
	(!!recurrence || !('recurrenceScale' in timer)) &&
	timerActions.some(isActionFinished) &&
	timerActions.every(
		(action) => isActionFinished(action) || isActionBlank(action)
	);

// What to store for a timer: what is missing in the panel stays as it was in
// `stored`, the timer when the panel was opened.

const getStorableTimer = (timer, stored) => {
	const {recurrence, recurrenceScale, ...storable} = timer;

	const timerActions = timer.timerActions
		.map((action) =>
			isActionFinished(action)
				? action
				: stored?.timerActions.find(
						({identifier}) => identifier === action.identifier
				  )
		)
		.filter((action) => action && isActionFinished(action));

	Object.assign(storable, {
		duration: timer.duration || stored?.duration,
		name: hasText(timer.name) ? timer.name : stored?.name,
		timerActions: timerActions.length
			? timerActions
			: stored?.timerActions || [],
	});

	if (recurrence) {
		Object.assign(storable, {recurrence, recurrenceScale});
	}
	else if (recurrenceScale && stored?.recurrence) {
		Object.assign(storable, {
			recurrence: stored.recurrence,
			recurrenceScale: stored.recurrenceScale,
		});
	}

	return isTimerFinished(storable) ? storable : stored;
};

export {getStorableTimer, isTimerBlank, isTimerFinished};
