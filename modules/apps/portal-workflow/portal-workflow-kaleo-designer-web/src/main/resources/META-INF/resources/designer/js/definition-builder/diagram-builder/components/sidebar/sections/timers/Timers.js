/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {useContext, useEffect, useRef, useState} from 'react';

import {DEFAULT_LANGUAGE} from '../../../../../source-builder/constants';
import {DiagramBuilderContext} from '../../../../DiagramBuilderContext';
import {toUserReference} from '../../../../util/lookup';
import useUnfinishedFields from '../shared-components/useUnfinishedFields';
import Timer from './Timer';
import {getStorableTimer, isTimerBlank, isTimerFinished} from './utils';

const isUnfinished = (section) =>
	!isTimerBlank(section) && !isTimerFinished(section);

// The panel changes actions in place.

const copy = (section) => ({
	...section,
	timerActions: section.timerActions.map((action) => ({...action})),
});

const Timers = ({sections, setContentName, setErrors}) => {
	const {selectedItem, setSelectedItem} = useContext(DiagramBuilderContext);
	const [timerSections, setTimerSections] = useState([
		{identifier: `${Date.now()}-0`},
	]);

	const mounted = useRef(false);
	const storedSections = useRef({});

	useUnfinishedFields(setErrors, timerSections.some(isUnfinished));

	useEffect(() => {
		// Opening the sidebar must not rewrite the stored timers.

		if (!mounted.current) {
			mounted.current = true;

			return;
		}

		const serializableSections = timerSections
			.filter(({timerActions}) => timerActions)
			.map((section) =>
				getStorableTimer(
					section,
					storedSections.current[section.identifier]
				)
			)
			.filter(Boolean);

		let taskTimers;
		if (serializableSections.length !== 0) {
			taskTimers = {
				blocking: serializableSections.map((section) => {
					// A stored timer without <blocking> stays without it.

					if ('blocking' in section) {
						return section.blocking;
					}

					return section.recurrence && section.recurrenceScale
						? 'false'
						: 'true';
				}),
				delay: serializableSections.map(
					({
						duration,
						durationScale,
						recurrence,
						recurrenceScale,
					}) => {
						const delay = {
							duration: [duration],
							scale: [durationScale],
						};
						if (recurrence && recurrenceScale) {
							delay.duration.push(recurrence);
							delay.scale.push(recurrenceScale);
						}

						return delay;
					}
				),
				description: serializableSections.map(
					({description}) => description
				),
				name: serializableSections.map(({name}) => name),
				reassignments: serializableSections.map(({timerActions}) => {
					const filteredTimerActions = timerActions.filter(
						({actionType}) => actionType === 'reassignments'
					);
					if (filteredTimerActions.length) {
						const reassignments = {};

						reassignments.assignmentType = filteredTimerActions.map(
							({assignmentType}) => assignmentType
						);

						if (
							reassignments.assignmentType[0] ===
							'resourceActions'
						) {
							reassignments.resourceAction = filteredTimerActions.map(
								({resourceAction}) => resourceAction
							);
						}
						else if (
							reassignments.assignmentType[0] === 'roleId'
						) {
							reassignments.roleId = filteredTimerActions.map(
								({roleId}) => roleId
							);
							reassignments.roleType = filteredTimerActions.map(
								({roleType}) => roleType
							)[0];
						}
						else if (
							reassignments.assignmentType[0] ===
							'scriptedReassignment'
						) {
							reassignments.assignmentType = [
								'scriptedAssignment',
							];
							reassignments.script = filteredTimerActions.map(
								({script}) => script
							)[0];

							reassignments.scriptLanguage = filteredTimerActions.map(
								({scriptLanguage}) =>
									scriptLanguage || [DEFAULT_LANGUAGE]
							)[0];
						}
						else if (
							reassignments.assignmentType[0] === 'user' &&
							filteredTimerActions[0].sectionData
						) {
							Object.assign(
								reassignments,
								toUserReference(
									filteredTimerActions[0].sectionData
								)
							);
						}
						else if (
							reassignments.assignmentType[0] === 'roleType' &&
							Object.keys(filteredTimerActions[0]).includes(
								'sectionData'
							)
						) {
							reassignments.autoCreate = filteredTimerActions[0].sectionData.map(
								({autoCreate}) => autoCreate
							);
							reassignments.roleName = filteredTimerActions[0].sectionData.map(
								({roleName}) => roleName
							);
							reassignments.roleType = filteredTimerActions[0].sectionData.map(
								({roleType}) => roleType
							);
						}

						return reassignments;
					}

					return {};
				}),
				timerActions: serializableSections.map(({timerActions}) => {
					const filteredTimerActions = timerActions.filter(
						({actionType}) => actionType === 'timerActions'
					);

					if (filteredTimerActions.length) {
						return {
							description: filteredTimerActions.map(
								({description}) => description
							),
							executionType: filteredTimerActions.map(
								({executionType}) => executionType
							),
							name: filteredTimerActions.map(({name}) => name),
							priority: filteredTimerActions.map(
								({priority}) => priority
							),
							script: filteredTimerActions.map(
								({script}) => script
							),
							scriptLanguage: filteredTimerActions.map(
								({scriptLanguage}) => scriptLanguage
							),
						};
					}

					return {};
				}),

				timerNotifications: serializableSections.map(
					({timerActions}) => {
						const filteredTimerActions = timerActions.filter(
							({actionType}) =>
								actionType === 'timerNotifications'
						);

						if (filteredTimerActions.length) {
							return {
								description: filteredTimerActions.map(
									({description}) => description
								),
								name: filteredTimerActions.map(
									({name}) => name
								),
								notificationTypes: filteredTimerActions.map(
									({notificationTypes}) => notificationTypes
								),
								recipients: filteredTimerActions.map(
									({otherRecipients = [], recipients}) => [
										recipients,
										...otherRecipients,
									]
								),
								template: filteredTimerActions.map(
									({template}) => template
								),
								templateLanguage: filteredTimerActions.map(
									({templateLanguage}) => templateLanguage
								),
							};
						}

						return {};
					}
				),
			};
		}
		else {
			taskTimers = null;
		}
		setSelectedItem((previousItem) => ({
			...previousItem,
			data: {...previousItem.data, taskTimers},
		}));

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [timerSections]);

	function filterSectionDataProperty(data, index, propertyName) {
		return data.some((entry) => entry[0] === propertyName)
			? data.filter((entry) => entry[0] === propertyName)[0][1][index]
			: null;
	}

	const getAllTimerActions = (index) => {
		const allTimerActions = {
			reassignments: Object.entries(
				selectedItem.data.taskTimers.reassignments[index]
			),
			timerActions: Object.entries(
				selectedItem.data.taskTimers.timerActions[index]
			),
			timerNotifications: Object.entries(
				selectedItem.data.taskTimers.timerNotifications[index]
			),
		};
		const sections = [];

		if (allTimerActions.reassignments.length) {
			const data = allTimerActions.reassignments;
			for (let index = 0; index < data[0][1].length; index++) {
				const section = {};

				section.actionType = 'reassignments';
				section.identifier = `${Date.now()}-${index}`;
				section.assignmentType = data.find(
					(entry) => entry[0] === 'assignmentType'
				)[1][index];

				if (section.assignmentType === `resourceActions`) {
					section.resourceAction = data.find(
						(entry) => entry[0] === 'resourceAction'
					)[1];
				}
				else if (section.assignmentType === 'roleId') {
					section.roleId = data.find(
						(entry) => entry[0] === 'roleId'
					)[1];
					section.roleType = data.find(
						(entry) => entry[0] === 'roleType'
					)?.[1];
				}
				else if (section.assignmentType === 'scriptedAssignment') {
					section.assignmentType = 'scriptedReassignment';

					section.script = data.find(
						(entry) => entry[0] === 'script'
					)[1];
					section.scriptLanguage = data.find(
						(entry) => entry[0] === 'scriptLanguage'
					)?.[1];
				}
				else if (
					section.assignmentType === 'user' &&
					data.some((entry) => entry[0] === 'emailAddress')
				) {
					section.sectionData = data
						.find((entry) => entry[0] === 'emailAddress')[1]
						.map((email, index) => ({
							emailAddress: email,
							identifier: `${Date.now()}-${index}`,
						}));
				}
				else if (
					section.assignmentType === 'user' &&
					data.some((entry) => entry[0] === 'screenName')
				) {
					section.sectionData = data
						.find((entry) => entry[0] === 'screenName')[1]
						.map((screenName, index) => ({
							identifier: `${Date.now()}-${index}`,
							screenName,
						}));
				}
				else if (
					section.assignmentType === 'user' &&
					data.some((entry) => entry[0] === 'userId')
				) {
					section.sectionData = data
						.find((entry) => entry[0] === 'userId')[1]
						.map((userId, index) => ({
							identifier: `${Date.now()}-${index}`,
							userId,
						}));
				}
				else if (
					section.assignmentType === 'roleType' &&
					data.some((entry) => entry[0] === 'roleName')
				) {
					section.sectionData = data
						.find((entry) => entry[0] === 'roleName')[1]
						.map((_, index) => ({
							autoCreate: filterSectionDataProperty(
								data,
								index,
								'autoCreate'
							),
							identifier: `${Date.now()}-${index}`,
							roleName: filterSectionDataProperty(
								data,
								index,
								'roleName'
							),
							roleType: filterSectionDataProperty(
								data,
								index,
								'roleType'
							),
						}));
				}
				else {
					section.assignmentType = 'assetCreator';
				}

				sections.push(section);
			}
		}

		if (allTimerActions.timerActions.length) {
			const data = allTimerActions.timerActions;
			for (let index = 0; index < data[0][1].length; index++) {
				const section = {};

				section.actionType = 'timerActions';
				section.description = data.find(
					(entry) => entry[0] === 'description'
				)[1][index];
				section.executionType = data.find(
					(entry) => entry[0] === 'executionType'
				)[1][index];
				section.identifier = `${Date.now()}-${sections.length}`;
				section.name = data.find((entry) => entry[0] === 'name')[1][
					index
				];
				section.priority = data.find(
					(entry) => entry[0] === 'priority'
				)[1][index];
				section.script = data.find((entry) => entry[0] === 'script')[1][
					index
				];
				section.scriptLanguage = data.find(
					(entry) => entry[0] === 'scriptLanguage'
				)[1][index];
				sections.push(section);
			}
		}

		if (allTimerActions.timerNotifications.length) {
			const data = allTimerActions.timerNotifications;
			for (let index = 0; index < data[0][1].length; index++) {
				const section = {};

				section.actionType = 'timerNotifications';
				section.description = data.find(
					(entry) => entry[0] === 'description'
				)[1][index];
				section.identifier = `${Date.now()}-${sections.length}`;
				section.name = data.find((entry) => entry[0] === 'name')[1][
					index
				];
				section.notificationTypes = data.find(
					(entry) => entry[0] === 'notificationTypes'
				)[1][index];

				let recipients = data.find(
					(entry) => entry[0] === 'recipients'
				)[1][index];

				// The panel only shows the first recipient, so keep the others.

				if (Array.isArray(recipients)) {
					[recipients, ...section.otherRecipients] = recipients;
				}

				section.recipients = recipients;
				section.template = data.find(
					(entry) => entry[0] === 'template'
				)[1][index];
				section.templateLanguage = data.find(
					(entry) => entry[0] === 'templateLanguage'
				)[1][index];
				sections.push(section);
			}
		}

		return sections;
	};

	useEffect(() => {
		if (selectedItem.data.taskTimers?.delay) {
			const deserializedSections = [];

			for (
				let index = 0;
				index < selectedItem.data.taskTimers.delay.length;
				index++
			) {
				const section = {
					blocking: selectedItem.data.taskTimers.blocking?.[index],
					description:
						selectedItem.data.taskTimers.description?.[index],
					duration:
						selectedItem.data.taskTimers.delay[index].duration[0],
					durationScale:
						selectedItem.data.taskTimers.delay[index].scale[0],
					identifier: `${Date.now()}-${index}`,
					name: selectedItem.data.taskTimers.name[index],
					timerActions: getAllTimerActions(index),
				};

				if (
					selectedItem.data.taskTimers.delay[index].duration
						.length === 2
				) {
					section.recurrence =
						selectedItem.data.taskTimers.delay[index].duration[1];
					section.recurrenceScale =
						selectedItem.data.taskTimers.delay[index].scale[1];
				}

				deserializedSections.push(section);

				storedSections.current[section.identifier] = copy(section);
			}

			setTimerSections(deserializedSections);
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<div hidden={sections.includes('timerSourceCode')}>
			{timerSections.map((timerData, index) => (
				<Timer
					description={timerData.description}
					duration={timerData.duration}
					durationScale={timerData.durationScale}
					key={`section-${timerData.identifier}`}
					name={timerData.name}
					recurrence={timerData.recurrence}
					recurrenceScale={timerData.recurrenceScale}
					sectionsLength={timerSections?.length}
					setContentName={setContentName}
					setErrors={setErrors}
					setTimerSections={setTimerSections}
					timerActions={timerData.timerActions}
					timerIdentifier={timerData.identifier}
					timersIndex={index}
					unfinished={isUnfinished(timerData)}
				/>
			))}
		</div>
	);
};

export default Timers;
