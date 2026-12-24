/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {uuidv4} from '../util/helpers';
import {DEFAULT_LANGUAGE} from './constants';
import {
	parseActions,
	parseAssignments,
	parseNotifications,
	parseTimers,
} from './utils';
import XMLDefinition from './xmlDefinition';

export default function DeserializeUtil(content) {
	const instance = this;

	instance.definition = new XMLDefinition({
		value: content,
	});
}

DeserializeUtil.prototype = {
	getElements() {
		const instance = this;

		const elements = [];

		const nodesNames = [];

		instance.definition.forEachField((_, fieldData) => {
			fieldData.results.forEach((node) => {
				if (node.name) {
					nodesNames.push(node.name);
				}
				else if (node.id) {
					nodesNames.push(node.id);
				}
			});
		});

		instance.definition.forEachField((tagName, fieldData) => {
			fieldData.results.forEach((node, index) => {
				const element = instance.definition.getElement(tagName, index);

				if (node.actions?.length) {

					// An empty <template/> is still a notification.

					const isNotification = (item) =>
						item.template !== undefined ||
						item['notification-type'] !== undefined;

					const actionElements = Array.from(element.children).find(
						(child) => child.tagName === 'actions'
					).children;

					node.notificationElements = Array.from(
						actionElements
					).filter((_, index) => isNotification(node.actions[index]));

					node.notifications = node.actions.filter(isNotification);

					node.actions = node.actions.filter(
						(item) => !isNotification(item)
					);
				}

				const position = {};
				let type = tagName;

				if (node.initial) {
					type = 'start';
				}

				const metadata = node.metadata && JSON.parse(node.metadata);

				if (
					metadata?.terminal ||
					(type === 'state' && !node.transitions && !metadata)
				) {
					type = 'end';
				}

				const [x, y] = metadata?.xy || [];

				const autoPositioned = x === undefined || y === undefined;

				position.x = x ?? Math.floor(Math.random() * 800);
				position.y = y ?? Math.floor(Math.random() * 500);

				const data = {
					description: node.description,
					script: node.script,
				};

				if (type === 'condition') {
					data.scriptLanguage =
						node.scriptLanguage || DEFAULT_LANGUAGE;
				}

				if (type === 'task') {
					if (node.assignments) {
						data.assignments = parseAssignments(node);
					}
					if (node.taskTimers) {
						node.taskTimerElements = element.querySelectorAll(
							'task-timer'
						);

						data.taskTimers = parseTimers(node);
					}

					data.scriptLanguage =
						node.scriptLanguage || DEFAULT_LANGUAGE;
				}

				data.actions = node.actions?.length && parseActions(node);

				data.notifications =
					node.notifications?.length && parseNotifications(node);

				let nodeName;

				if (node.id) {
					nodeName = node.id;
				}
				else if (node.name) {
					nodeName = node.name;
				}
				else {
					return;
				}

				// `autoPositioned` marks a random placeholder position; the
				// diagram lays such nodes out instead of keeping it.

				elements.push({
					...(autoPositioned && {autoPositioned}),
					data,
					id: nodeName,
					position,
					type,
				});

				const transitions = node.transitions;

				if (transitions) {

					// Like the engine: a missing <default> means true, and the
					// last of several default transitions is followed.

					const followedTransition = transitions
						.filter(
							(transition) =>
								!transition.default ||
								transition.default === 'true'
						)
						.pop();

					const transitionsNames = [];

					transitions.forEach((transition) => {
						let transitionName;

						if (transition.id) {
							transitionName = transition.id;
						}
						else if (transition.name) {
							transitionName = transition.name;
						}
						else {
							return;
						}

						if (transitionsNames.includes(transitionName)) {
							transitionName = `${nodeName}_${transitionName}_${transition.target}`;
						}
						else {
							transitionsNames.push(transitionName);
						}
						const defaultEdge =
							transition.default === 'true' ||
							transition === followedTransition;

						elements.push({
							arrowHeadType: 'arrowclosed',
							data: {
								defaultEdge,
								name: transitionName,
							},
							id: uuidv4(),
							source: nodeName,
							target: transition.target,
							type: 'transition',
						});
					});
				}
			});
		});

		return elements;
	},

	/**
	 * Returns the XML parse error message, or null if the definition parsed.
	 * An invalid definition yields no elements and no metadata, so callers
	 * must check this to tell "invalid" from "empty".
	 */
	getError() {
		return this.definition.getError();
	},

	getMetadata() {
		const instance = this;

		return instance.definition.getDefinitionMetadata();
	},

	updateXMLDefinition(content) {
		const instance = this;

		instance.definition = new XMLDefinition({
			value: content,
		});
	},
};
