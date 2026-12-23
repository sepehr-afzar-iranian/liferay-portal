/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {useContext, useEffect, useRef, useState} from 'react';
import {isEdge, isNode} from 'react-flow-renderer';

import {DefinitionBuilderContext} from '../../../DefinitionBuilderContext';
import {DiagramBuilderContext} from '../../DiagramBuilderContext';
import confirmLeave from '../../util/confirmLeave';
import SidebarBody from './SidebarBody';
import SidebarHeader from './SidebarHeader';
import sectionComponents from './sections/sectionComponents';

export const contents = {
	actions: {
		backButton: (setContentName, selectedItemType) => () =>
			setContentName(selectedItemType),
		deleteFunction: (setSelectedItem) => () =>
			setSelectedItem((previousValue) => ({
				...previousValue,
				data: {
					...previousValue.data,
					actions: null,
				},
			})),
		sections: ['actions'],
		showDeleteButton: true,
		title: Liferay.Language.get('actions'),
	},
	assignments: {
		backButton: (setContentName) => () => setContentName('task'),
		deleteFunction: (setSelectedItem) => () =>
			setSelectedItem((previousValue) => ({
				...previousValue,
				data: {
					...previousValue.data,
					assignments: null,
				},
			})),
		sections: ['assignments'],
		showDeleteButton: true,
		title: Liferay.Language.get('assignments'),
	},
	condition: {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('condition-node'),
	},
	end: {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('end'),
	},
	fork: {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('fork-node'),
	},
	join: {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('join-node'),
	},
	'join-xor': {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('join-xor-node'),
	},
	notifications: {
		backButton: (setContentName, selectedItemType) => () =>
			setContentName(selectedItemType),
		deleteFunction: (setSelectedItem) => () =>
			setSelectedItem((previousValue) => ({
				...previousValue,
				data: {
					...previousValue.data,
					notifications: null,
				},
			})),
		sections: ['notifications'],
		showDeleteButton: true,
		title: Liferay.Language.get('notifications'),
	},
	'scripted-assignment': {
		backButton: (setContentName) => () => setContentName('assignments'),
		sections: ['sourceCode'],
		showDeleteButton: false,
		title: Liferay.Language.get('scripted-assignment'),
	},
	'scripted-reassignment': {
		backButton: (setContentName) => () => setContentName('timers'),

		// The timers stay mounted, but hidden, as they hold the script.

		sections: ['timers', 'timerSourceCode'],
		showDeleteButton: false,
		title: Liferay.Language.get('scripted-reassignment'),
	},
	start: {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('start'),
	},
	state: {
		sections: ['nodeInformation', 'notificationsSummary', 'actionsSummary'],
		showDeleteButton: true,
		title: Liferay.Language.get('state'),
	},
	task: {
		sections: [
			'nodeInformation',
			'assignmentsSummary',
			'notificationsSummary',
			'actionsSummary',
			'timersSummary',
		],
		showDeleteButton: true,
		title: Liferay.Language.get('task'),
	},
	timers: {
		backButton: (setContentName) => () => setContentName('task'),
		deleteFunction: (setSelectedItem) => () =>
			setSelectedItem((previousValue) => ({
				...previousValue,
				data: {
					...previousValue.data,
					taskTimers: null,
				},
			})),
		sections: ['timers'],
		showDeleteButton: true,
		title: Liferay.Language.get('timers'),
	},
	transition: {
		sections: ['edgeInformation'],
		showDeleteButton: true,
		title: Liferay.Language.get('transition'),
	},
};

const getItemContentName = (item) => {
	if (!item?.id) {
		return '';
	}

	return isEdge(item) ? 'transition' : item.type;
};

const errorsDefaultValues = {
	id: false,
};

export default function Sidebar() {
	const {blockingError, setBlockingError} = useContext(
		DefinitionBuilderContext
	);

	const {
		selectedItem,
		setSelectedItem,
		setSelectedItemNewId,
		setSelectedTransitionNewName,
	} = useContext(DiagramBuilderContext);

	// The sections keep what they show in their state, so every selected item
	// gets its own. The ID of a node is its name, which can be changed.

	const itemRef = useRef({key: 0});

	if (itemRef.current.id !== selectedItem?.id) {
		const {id, key} = itemRef.current;

		itemRef.current = {
			id: selectedItem?.id,
			key: id && selectedItem?.renamedFrom === id ? key : key + 1,
		};
	}

	const itemKey = itemRef.current.key;

	const [openContent, setOpenContent] = useState({});

	const contentName =
		openContent.itemKey === itemKey
			? openContent.name
			: getItemContentName(selectedItem);

	const setContentName = (name) => setOpenContent({itemKey, name});

	const [errors, setErrors] = useState(errorsDefaultValues);

	const clearErrors = () => {
		setErrors(errorsDefaultValues);
	};

	const defaultBackButton = () => {
		setSelectedItem(null);
		setSelectedItemNewId(null);
		setSelectedTransitionNewName(null);
		clearErrors();
	};

	useEffect(() => {
		setBlockingError(() => {
			if (
				errors?.id?.empty === true ||
				errors?.unfinishedFields?.length
			) {
				return {
					errorMessage: Liferay.Language.get(
						'please-fill-out-the-fields-before-saving-or-publishing'
					),
					errorType: 'emptyField',
				};
			}
			else if (errors?.id?.duplicated === true) {
				return {
					errorMessage: Liferay.Language.get(
						'please-rename-this-with-another-words'
					),
					errorType: 'duplicated',
				};
			}
			else {
				return {errorType: ''};
			}
		});

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [errors]);

	useEffect(() => {
		clearErrors();

		if (selectedItem?.id) {
			if (isNode(selectedItem)) {
				setSelectedItemNewId(null);
			}
			else if (isEdge(selectedItem)) {
				setSelectedTransitionNewName(null);
			}
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedItem?.id, setSelectedItemNewId, setSelectedTransitionNewName]);

	const content = contents[contentName];

	const backButton =
		content?.backButton?.(setContentName, selectedItem?.type) ||
		defaultBackButton;

	const title = content?.title ?? Liferay.Language.get('nodes');

	return (
		<div className="sidebar">
			<SidebarHeader
				backButtonFunction={() => {

					// The script of a timer goes back to its timer, still open.

					if (
						contentName === 'scripted-reassignment' ||
						confirmLeave(blockingError)
					) {
						backButton();
					}
				}}
				contentName={contentName}
				deleteButtonFunction={
					content?.deleteFunction?.(setSelectedItem) || null
				}
				showBackButton={!!content}
				showDeleteButton={content?.showDeleteButton}
				title={title}
			/>

			<SidebarBody displayDefaultContent={!content}>
				{content?.sections?.map((sectionKey) => {
					const SectionComponent = sectionComponents[sectionKey];

					return (
						<SectionComponent
							errors={errors}
							key={`${itemKey}-${sectionKey}`}
							sections={content?.sections || []}
							setContentName={setContentName}
							setErrors={setErrors}
						/>
					);
				})}
			</SidebarBody>
		</div>
	);
}
