/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton, {ClayButtonWithIcon} from '@clayui/button';
import PropTypes from 'prop-types';
import React, {useContext, useEffect, useState} from 'react';

import {DiagramBuilderContext} from '../../../../DiagramBuilderContext';
import TimerAction from './TimerAction';
import TimerDuration from './TimerDuration';
import TimerInfo from './TimerInfo';

const Timer = ({
	description,
	duration,
	durationScale,
	name,
	recurrence,
	recurrenceScale,
	sectionsLength,
	setContentName,
	setErrors,
	setTimerSections,
	timerActions,
	timerIdentifier,
	timersIndex,
	unfinished,
}) => {
	const {selectedItem} = useContext(DiagramBuilderContext);
	const [actionSections, setActionSections] = useState(
		timerActions?.length
			? timerActions
			: [{actionType: 'timerActions', identifier: `${Date.now()}-0`}]
	);

	useEffect(() => {
		if (timerActions?.length) {
			setActionSections(timerActions);

			return;
		}

		setActionSections([
			{actionType: 'timerActions', identifier: `${Date.now()}-0`},
		]);

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		setTimerSections((previousSections) =>
			previousSections.map((section) =>
				section.identifier === timerIdentifier
					? {...section, timerActions: actionSections}
					: section
			)
		);

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [actionSections]);

	const deleteTimer = () => {
		setTimerSections((prevSections) => {
			const newSections = prevSections.filter(
				(prevSection) => prevSection.identifier !== timerIdentifier
			);

			return newSections;
		});
	};

	const handleClickNew = (prev) => [
		...prev,
		{
			identifier: `${Date.now()}-${prev.length}`,
		},
	];

	return (
		<div className="panel">
			<TimerInfo
				description={description}
				name={name}
				selectedItem={selectedItem}
				setTimerSections={setTimerSections}
				timerIdentifier={timerIdentifier}
				timersIndex={timersIndex}
				unfinished={unfinished}
			/>

			<TimerDuration
				duration={duration}
				durationScale={durationScale}
				recurrence={recurrence}
				recurrenceScale={recurrenceScale}
				selectedItem={selectedItem}
				setTimerSections={setTimerSections}
				timerIdentifier={timerIdentifier}
				timersIndex={timersIndex}
				unfinished={unfinished}
			/>

			{actionSections.map((actionData, index) => (
				<TimerAction
					actionData={actionData}
					actionSectionsIndex={index}
					key={`section-${actionData.identifier}`}
					reassignments={actionSections.some(
						({actionType}) => actionType === 'reassignments'
					)}
					sectionsLength={actionSections?.length}
					setActionSections={setActionSections}
					setContentName={setContentName}
					setErrors={setErrors}
					timersIndex={timersIndex}
				/>
			))}

			<div className="sheet-subtitle" />

			<div className="autofit-float autofit-padded-no-gutters-x autofit-row autofit-row-center mb-3">
				<div className="autofit-col">
					<ClayButton
						displayType="secondary"
						onClick={() => {
							setTimerSections((prev) => handleClickNew(prev));
						}}
					>
						{Liferay.Language.get('new-timer')}
					</ClayButton>
				</div>

				{sectionsLength > 1 && (
					<div className="autofit-col autofit-col-end">
						<ClayButtonWithIcon
							className="delete-button"
							displayType="unstyled"
							onClick={deleteTimer}
							symbol="trash"
						/>
					</div>
				)}
			</div>
		</div>
	);
};

Timer.propTypes = {
	sectionsLength: PropTypes.number.isRequired,
	setTimerSections: PropTypes.func.isRequired,
	timerActions: PropTypes.array,
	timerIdentifier: PropTypes.string.isRequired,
	timersIndex: PropTypes.number.isRequired,
	unfinished: PropTypes.bool,
};

export default Timer;
