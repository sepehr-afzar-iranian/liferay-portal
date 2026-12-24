/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom/extend-expect';
import {
	act,
	cleanup,
	createEvent,
	fireEvent,
	wait,
} from '@testing-library/react';
import fs from 'fs';
import path from 'path';

import canonical from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/canonicalXML';
import * as serializeUtil from '../../../../src/main/resources/META-INF/resources/designer/js/definition-builder/source-builder/serializeUtil';
import {
	$,
	click,
	clickEdge,
	clickNode,
	connect,
	drop,
	editSource,
	flush,
	getAction,
	getButton,
	getDefinition,
	getEdgeLabels,
	getNodeLabels,
	getNotification,
	mockFetch,
	mockNodeSize,
	renderDesigner,
	save,
	texts,
	type,
} from '../../../utils/designer';

const ROLES = {
	10: {id: 10, name: 'Role A', roleType: 'regular'},
	20: {id: 20, name: 'Role B', roleType: 'regular'},
};

const USERS = ['a', 'c'].map((name, index) => ({
	alternateName: name,
	emailAddress: `${name}@liferay.com`,
	id: index + 1,
	name: `User ${name}`,
}));

const NOT_FOUND = {status: 'NOT_FOUND'};

const respond = (url) => {
	const [, resource, id] = url.match(/\/v1\.0\/([\w-]+)(?:\/(\w+))?/) || [];

	if (resource === 'roles') {
		return id ? ROLES[id] || NOT_FOUND : {items: Object.values(ROLES)};
	}

	if (id) {
		return USERS.find((user) => String(user.id) === id) || NOT_FOUND;
	}

	return {
		items: USERS.filter(
			({alternateName, emailAddress}) =>
				url.includes(`emailAddress eq '${emailAddress}'`) ||
				url.includes(`alternateName eq '${alternateName}'`)
		),
	};
};

const ASSIGNED = '<assignments><user /></assignments>';

const roleId = (id) => `<roles><role><role-id>${id}</role-id></role></roles>`;

const BOSS =
	'<roles><role><role-type>regular</role-type><name>Boss</name></role></roles>';

const emails = (...names) =>
	names
		.map(
			(name) =>
				`<user><email-address>${name}@liferay.com</email-address></user>`
		)
		.join('');

const notify = (...notifications) =>
	getDefinition(
		`<actions>${notifications
			.map(getNotification)
			.join('')}</actions>${ASSIGNED}`
	);

const timer = (content, blocking = '<blocking>true</blocking>') =>
	getDefinition(`${ASSIGNED}<task-timers><task-timer>
		<name>timer</name>
		<delay><duration>1</duration><scale>day</scale></delay>
		${blocking}
		<timer-actions>${content}</timer-actions>
	</task-timer></task-timers>`);

const byId = (id) => Array.from(document.querySelectorAll(`#${id}`));

const pick = async (inputId, name) => {
	fireEvent.focus($(`#${inputId}`));

	await flush();

	const item = Array.from(
		document.querySelectorAll('.dropdown-item')
	).find(({textContent}) => textContent === name);

	fireEvent.mouseDown(item);

	await click(item);
};

const timerNotify = (...notifications) =>
	timer(
		notifications
			.map(getNotification)
			.join('')
			.replace(/<(\/?)notification>/g, '<$1timer-notification>')
			.replace(/<execution-type>.*<\/execution-type>/g, '')
	);

const openNotifications = async (names) => {
	await clickNode('Review');
	await click(getButton(names));
};

const expectBlocked = (blocked) =>
	['save', 'publish'].forEach((name) =>
		expect(getButton(name).disabled).toBe(blocked)
	);

const setDuration = (index, value) =>
	type(document.querySelectorAll('[type="number"]')[index], value);

describe('Editing in the diagram and saving should', () => {
	const originalFetch = global.fetch;

	beforeEach(() => {
		mockFetch(respond);

		window.confirm = jest.fn(() => true);
	});

	afterEach(() => {
		cleanup();
		jest.restoreAllMocks();

		global.fetch = originalFetch;
	});

	describe('for names (C2)', () => {
		beforeEach(mockNodeSize);

		it('post readable unique names for a new workflow', async () => {
			await renderDesigner();

			expect(getNodeLabels()).toEqual(['start', 'end']);

			await drop('task', 900);
			await drop('task', 1500);

			expect(getNodeLabels()).toEqual([
				'start',
				'end',
				'task-1',
				'task-2',
			]);

			connect('start', 'task-1');
			connect('task-1', 'end');
			connect('task-1', 'task-2');

			await flush();

			expect(getEdgeLabels().sort()).toEqual([
				'transition-1',
				'transition-1',
				'transition-2',
			]);

			const doc = await save();

			expect(texts(doc, 'state > name, task > name')).toEqual([
				'start',
				'end',
				'task-1',
				'task-2',
			]);
			expect(texts(doc, 'state transition > name')).toEqual([
				'transition-1',
			]);
			expect(texts(doc, 'task transition > name')).toEqual([
				'transition-1',
				'transition-2',
			]);
		});

		it('skip names that the definition already uses', async () => {
			await renderDesigner({
				content: getDefinition(ASSIGNED)
					.replace(/Review/g, 'task-1')
					.replace('>done<', '>transition-1<'),
			});

			await drop('task', 1500);

			expect(getNodeLabels()).toContain('task-2');

			connect('task-1', 'task-2');

			await flush();

			expect(texts(await save(), 'task transition > name')).toEqual([
				'transition-1',
				'transition-2',
			]);
		});

		it('offer no label, and show and post the name typed by the user', async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});

			await clickNode('Review');

			expect($('.sidebar').textContent).not.toContain('label');

			await type($('#workflowDefinitionBaseNodeName'), 'Legal');

			expect(getNodeLabels()).toContain('Legal');

			await clickEdge('done');

			expect($('.sidebar').textContent).not.toContain('label');

			await type($('#transitionName'), 'approve');

			expect(getEdgeLabels()).toContain('approve');

			const doc = await save();

			expect(texts(doc, 'task > name')).toEqual(['Legal']);
			expect(texts(doc, 'state transition > target')).toEqual(['Legal']);
			expect(texts(doc, 'task transition > name')).toEqual(['approve']);
		});

		it('block saving while a transition name is blank or taken', async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});

			connect('begin', 'finish');

			await flush();

			await type($('#transitionName'), '');

			expect(getButton('save')).toBeDisabled();

			await type($('#transitionName'), 'go');

			expect(getButton('save')).toBeDisabled();

			await type($('#transitionName'), 'skip');

			expect(getButton('save')).not.toBeDisabled();
		});
	});

	it('write no placeholder description when a node is clicked (I8)', async () => {
		await renderDesigner({content: getDefinition(ASSIGNED)});

		await clickNode('Review');

		expect($('#workflowDefinitionBaseNodeDescription')).toHaveValue('');

		await clickNode('begin');

		expect((await save()).querySelector('description')).toBeNull();
	});

	describe('for notifications', () => {
		it('keep the recipients of the notifications that stay (C1)', async () => {
			await renderDesigner({
				content: notify(
					{name: 'one', recipients: roleId(10)},
					{name: 'two', recipients: roleId(20)},
					{name: 'three', recipients: ''}
				),
			});

			await openNotifications('one,two,three');

			await click(document.querySelectorAll('.delete-button')[0]);

			const doc = await save();

			expect(texts(doc, 'notification > name')).toEqual(['two', 'three']);
			expect(texts(doc, 'notification role-id')).toEqual(['20']);
			expect(doc.querySelectorAll('recipients')).toHaveLength(1);
		});

		it('keep the types the designer does not list (I3)', async () => {
			await renderDesigner({
				content: notify(
					{name: 'one', types: ['push-notification', 'email']},
					{name: 'two', types: ['im']}
				),
			});

			await openNotifications('one,two');

			fireEvent.blur(byId('notificationName')[0]);

			await type(byId('notificationName')[1], 'renamed');

			const doc = await save();

			expect(texts(doc, 'notification > name')).toEqual([
				'one',
				'renamed',
			]);
			expect(texts(doc, 'notification-type')).toEqual([
				'push-notification',
				'email',
				'im',
			]);
		});

		it('leave an unfinished one out, and keep its neighbours aligned (I4)', async () => {
			await renderDesigner({
				content: notify({name: 'one', recipients: roleId(10)}),
			});

			await openNotifications('one');

			await click(getButton('new-notification'));
			await click(getButton('new-notification'));

			const [name, template] = ['notificationName', 'template'].map(
				(id) => byId(id)[2]
			);

			await type(byId('notificationName')[0], 'edited');
			await type(name, 'third');
			await type(template, 'text');

			const types = byId('notification-types')[2];

			fireEvent.change(types, {target: {value: 'email'}});
			fireEvent.keyDown(types, {key: 'Enter'});

			await flush();

			fireEvent.blur(types);

			await flush();

			const doc = await save();

			expect(texts(doc, 'notification > name')).toEqual([
				'edited',
				'third',
			]);
			expect(texts(doc, 'notification role-id')).toEqual(['10']);
			expect(doc.querySelectorAll('recipients > user')).toHaveLength(1);
			expect(doc.documentElement.textContent).not.toMatch(
				/undefined|null/
			);
		});

		it('leave no empty <actions> when only an unfinished one stays (I4)', async () => {
			await renderDesigner({content: notify({name: 'one'})});

			await openNotifications('one');
			await click(getButton('new-notification'));
			await click(document.querySelectorAll('.delete-button')[0]);

			expect((await save()).querySelector('actions')).toBeNull();
		});

		['user-id', 'screen-name', 'email-address'].forEach((property) => {
			it(`notify the asset creator after a change from a user by ${property} (I6)`, async () => {
				const value =
					property === 'email-address'
						? 'a@liferay.com'
						: property === 'user-id'
						? '1'
						: 'a';

				await renderDesigner({
					content: notify({
						name: 'one',
						recipients: `<user><${property}>${value}</${property}></user>`,
					}).replace(
						'<recipients>',
						'<recipients receptionType="cc">'
					),
				});

				await openNotifications('one');

				expect($('#recipient-type')).toHaveValue('user');

				fireEvent.change($('#recipient-type'), {
					target: {value: 'assetCreator'},
				});

				await flush();

				const recipients = (await save()).querySelector('recipients');

				expect(recipients.children).toHaveLength(1);
				expect(recipients.children[0].tagName).toBe('user');
				expect(recipients.children[0].children).toHaveLength(0);
				expect(recipients.getAttribute('receptionType')).toBe('cc');
			});
		});

		it('keep users that cannot be looked up (I7)', async () => {
			await renderDesigner({
				content: notify({
					name: 'one',
					recipients: emails('a', 'gone', 'c'),
				}),
			});

			await openNotifications('one');

			await click(document.querySelectorAll('.delete-button')[0]);

			expect(texts(await save(), 'recipients email-address')).toEqual([
				'gone@liferay.com',
				'c@liferay.com',
			]);
		});

		it('keep users stored by ID that cannot be looked up (I7)', async () => {
			await renderDesigner({
				content: notify({
					name: 'one',
					recipients:
						'<user><user-id>1</user-id></user><user><user-id>99</user-id></user>',
				}),
			});

			await openNotifications('one');

			await click(document.querySelectorAll('.delete-button')[0]);

			const doc = await save();

			expect(texts(doc, 'recipients user-id')).toEqual(['99']);
			expect(texts(doc, 'recipients email-address')).toEqual([]);
		});

		it('ask for as many users as are stored (I7)', async () => {
			const fetchSpy = mockFetch(respond);

			fetchSpy.mockClear();

			await renderDesigner({
				content: notify({
					name: 'one',
					recipients: emails('a', 'gone', 'c'),
				}),
			});

			expect(fetchSpy.mock.calls[0][0]).toMatch(/&pageSize=3$/);
		});
	});

	it('leave an unfinished action out (I4)', async () => {
		await renderDesigner({
			content: getDefinition(
				`<actions>${getAction('one')}</actions>${ASSIGNED}`
			),
		});

		await clickNode('Review');
		await click(getButton('one'));
		await click(getButton('new-action'));
		await type(byId('name')[0], 'edited');

		await click(getButton('back'));

		expect(getButton('edited')).toBeTruthy();

		const doc = await save();

		expect(texts(doc, 'action > name')).toEqual(['edited']);
		expect(doc.documentElement.textContent).not.toMatch(/undefined|null/);
	});

	it('keep Save usable when serializing fails (I4)', async () => {
		await renderDesigner({content: getDefinition(ASSIGNED)});

		const error = jest.spyOn(console, 'error').mockImplementation(() => {});

		const preventError = (event) => event.preventDefault();

		window.addEventListener('error', preventError);

		jest.spyOn(serializeUtil, 'serializeDefinition').mockImplementationOnce(
			() => {
				throw new Error('broken');
			}
		);

		await click(getButton('save'));

		window.removeEventListener('error', preventError);

		error.mockRestore();

		expect(getButton('save')).not.toBeDisabled();
	});

	describe('for timers', () => {
		it('write no blocking when the definition has none (I5)', async () => {
			await renderDesigner({
				content: timer(
					'<timer-action><name>x</name><script>y</script><script-language>groovy</script-language></timer-action>',
					''
				),
			});

			await clickNode('begin');

			expect(texts(await save(), 'blocking')).toEqual([]);
		});

		it('not turn a timer without blocking into a blocking one when it is edited (I5)', async () => {
			await renderDesigner({
				content: timer(
					'<timer-action><name>x</name><script>y</script><script-language>groovy</script-language></timer-action>',
					''
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type($('#timerName'), 'renamed');

			const doc = await save();

			expect(texts(doc, 'task-timer > name')).toEqual(['renamed']);
			expect(texts(doc, 'blocking')).toEqual([]);
		});

		it('wait for the only action of a timer (I4)', async () => {
			await renderDesigner({
				content: timer(
					'<timer-action><name>x</name><script>y</script><script-language>groovy</script-language></timer-action>'
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type($('#action-type'), 'timerNotifications');

			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'timer-action > name')).toEqual(['x']);
		});

		it('keep unlisted notification types and unknown recipients (I3, I7)', async () => {
			await renderDesigner({
				content: timer(`<timer-notification>
					<name>n</name>
					<template>t</template>
					<template-language>text</template-language>
					<notification-type>im</notification-type>
					<recipients>${emails('a', 'gone')}</recipients>
				</timer-notification>`),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type($('#notificationName'), 'renamed');
			await click(document.querySelectorAll('.delete-button')[0]);

			const doc = await save();

			expect(texts(doc, 'timer-notification > name')).toEqual([
				'renamed',
			]);
			expect(texts(doc, 'notification-type')).toEqual(['im']);
			expect(texts(doc, 'recipients email-address')).toEqual([
				'gone@liferay.com',
			]);
		});

		it('keep reassigned users that cannot be looked up (I7)', async () => {
			await renderDesigner({
				content: timer(
					`<reassignments>${emails('a', 'gone')}</reassignments>`
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));

			expect(texts(await save(), 'reassignments email-address')).toEqual([
				'a@liferay.com',
				'gone@liferay.com',
			]);
		});

		const action = (name) =>
			`<timer-action><name>${name}</name><script>run</script><script-language>groovy</script-language></timer-action>`;

		const notification = (name, recipients = '<user />') =>
			`<timer-notification><name>${name}</name><template>t</template><template-language>text</template-language><notification-type>email</notification-type><recipients>${recipients}</recipients></timer-notification>`;

		const openTimer = async (content) => {
			await renderDesigner({content: timer(content)});
			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
		};

		it('delete an action without its neighbouring notification (N1)', async () => {
			await openTimer(
				action('a0') + action('a1') + notification('n0', emails('a'))
			);

			await click($('.delete-button'));

			const doc = await save();

			expect(texts(doc, 'timer-action > name')).toEqual(['a1']);
			expect(texts(doc, 'timer-notification > name')).toEqual(['n0']);
		});

		it('delete a notification without its neighbouring action (N1)', async () => {
			await openTimer(action('a0') + notification('n0', emails('a')));

			await click(document.querySelectorAll('.delete-button')[1]);

			const doc = await save();

			expect(texts(doc, 'timer-action > name')).toEqual(['a0']);
			expect(texts(doc, 'timer-notification > name')).toEqual([]);
		});

		it('not name another action after a late role (N2)', async () => {
			let reply;

			mockFetch((url) =>
				url.includes('/roles/')
					? new Promise((resolve) => {
							reply = resolve;
					  })
					: respond(url)
			);

			await openTimer(
				`${action('a0')}<reassignments>${roleId(10)}</reassignments>`
			);

			await click($('.delete-button'));

			reply(ROLES[10]);

			await flush();

			const doc = await save();

			expect(texts(doc, 'timer-action > name')).toEqual(['a0']);
			expect(texts(doc, 'reassignments')).toEqual([]);
		});

		it('wait for the role of a reassignment (N3)', async () => {
			await openTimer(action('a0'));

			await click(getButton('new-action'));
			await type(byId('action-type')[1], 'reassignments');
			await type($('#reassignment-type'), 'roleId');

			expectBlocked(true);

			await click(getButton('back'));

			const doc = await save();

			expect(texts(doc, 'timer-action > name')).toEqual(['a0']);
			expect(texts(doc, 'reassignments')).toEqual([]);
		});

		it('keep the language of a scripted reassignment', async () => {
			await openTimer(
				'<reassignments><scripted-assignment><script>run</script><script-language>beanshell</script-language></scripted-assignment></reassignments>'
			);

			expect(
				texts(await save(), 'reassignments script-language')
			).toEqual(['beanshell']);
		});

		it('open a notification to the asset creator for editing', async () => {
			await openTimer(notification('n0'));

			await type($('#notificationName'), 'renamed');

			const doc = await save();

			expect(texts(doc, 'timer-notification > name')).toEqual([
				'renamed',
			]);
			expect(texts(doc, 'recipients > user')).toEqual(['']);
		});

		it('wait for an action when only a blank one stays', async () => {
			await openTimer(action('a0'));

			await click(getButton('new-action'));
			await click($('.delete-button'));

			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'timer-action > name')).toEqual(['a0']);
		});
	});

	// The 7.3 schema allows a role ID or a role type and name, not both.

	describe('for a role picked in the designer', () => {
		const getRole = async (parent) =>
			Array.from(
				(await save()).querySelector(`${parent} role`).children
			).map(({tagName, textContent}) => [tagName, textContent.trim()]);

		const openAssignment = async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});
			await clickNode('Review');
			await click($('.current-node-data-area button'));
		};

		it('post only the ID of an assignee', async () => {
			await openAssignment();
			await type($('#assignment-type'), 'roleId');
			await pick('role-name', 'Role B');

			expect(await getRole('assignments')).toEqual([['role-id', '20']]);
		});

		it('post the type and the name of an assignee by role type', async () => {
			await openAssignment();
			await type($('#assignment-type'), 'roleType');
			await pick('role-type', 'Regular');
			await pick('role-name', 'Role B');

			expect((await getRole('assignments')).slice(0, 2)).toEqual([
				['role-type', 'regular'],
				['name', 'Role B'],
			]);
		});

		it('post only the ID of a recipient', async () => {
			await renderDesigner({content: notify({name: 'one'})});

			await openNotifications('one');
			await type($('#recipient-type'), 'role');
			await pick('role-name', 'Role B');

			expect(await getRole('recipients')).toEqual([['role-id', '20']]);
		});

		it('post only the ID of a new assignee of a timer', async () => {
			await renderDesigner({
				content: timer(`<reassignments>${roleId(10)}</reassignments>`),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await pick('role-name', 'Role B');

			expect(await getRole('reassignments')).toEqual([['role-id', '20']]);
		});
	});

	describe('while or after a lookup (I1, I2)', () => {
		const assign = (reference) =>
			getDefinition(`<assignments>${reference}</assignments>`);

		it('keep edits made before the reply arrives', async () => {
			let reply;

			mockFetch((url) =>
				url.includes('/roles/')
					? new Promise((resolve) => {
							reply = resolve;
					  })
					: respond(url)
			);

			await renderDesigner({content: assign(roleId(10))});

			await clickNode('begin');
			await type($('#workflowDefinitionBaseNodeDescription'), 'edited');

			reply(ROLES[10]);

			await flush();

			expect(texts(await save(), 'state > description')).toEqual([
				'edited',
			]);

			await clickNode('Review');

			expect($('.sidebar').textContent).toContain('Role A');
		});

		it('show the role of a node selected before the reply arrives, also after an edit (N4)', async () => {
			let reply;

			mockFetch((url) =>
				url.includes('/roles/')
					? new Promise((resolve) => {
							reply = resolve;
					  })
					: respond(url)
			);

			await renderDesigner({content: assign(roleId(10))});

			await clickNode('Review');

			reply(ROLES[10]);

			await flush();
			await type($('#workflowDefinitionBaseNodeDescription'), 'edited');

			expect($('.sidebar').textContent).toContain('Role A');
		});

		it('ignore replies for content that was replaced', async () => {
			const replies = [];

			mockFetch((url) =>
				url.includes('/roles/')
					? new Promise((resolve) => replies.push(resolve))
					: respond(url)
			);

			await renderDesigner({content: assign(roleId(10))});

			await click(getButton('source-view'));

			await editSource((xml) => xml.replace(/finish/g, 'finish2'));
			await click(getButton('diagram-view'));

			expect(getNodeLabels()).toContain('finish2');

			replies[0](ROLES[10]);

			await flush();

			expect(getNodeLabels()).toContain('finish2');
			expect(texts(await save(), 'state > name')).toEqual([
				'begin',
				'finish2',
			]);
		});

		[
			['pending', () => new Promise(() => {})],
			['rejected', () => Promise.reject(new Error('offline'))],
			['not found', () => NOT_FOUND],
		].forEach(([state, lookup]) => {
			[
				['a role', roleId(10), '10'],
				['a user by ID', '<user><user-id>5</user-id></user>', '5'],
				['a user by email address', emails('gone'), 'gone@liferay.com'],
				[
					'a user by screen name',
					'<user><screen-name>gone</screen-name></user>',
					'gone',
				],
			].forEach(([name, reference, shown]) => {
				it(`open ${name} whose lookup is ${state}, and post it unchanged`, async () => {
					mockFetch(lookup);

					await renderDesigner({content: assign(reference)});

					await clickNode('Review');

					expect($('.current-node-data-area').textContent).toContain(
						shown
					);

					await click($('.current-node-data-area button'));

					expect(getButton('save')).toBeTruthy();

					expect(texts(await save(), 'assignments')).toEqual([shown]);
				});
			});
		});
	});

	it('post stock definitions unchanged after every node was clicked', async () => {
		const content = fs.readFileSync(
			path.join(
				__dirname,
				'../../../dependencies/single-approver-definition.xml'
			),
			'utf8'
		);

		await renderDesigner({content});

		for (const name of getNodeLabels()) {
			await clickNode(name);
		}

		const doc = await save();

		expect(canonical(new XMLSerializer().serializeToString(doc))).toEqual(
			canonical(content)
		);
	});

	describe('for scripts', () => {
		const LANGUAGE = 'script-language';

		const script = (tag, language) =>
			`<${tag}><script>run</script><script-language>${language}</script-language></${tag}>`;

		const openTimer = async () => {
			await renderDesigner({
				content: timer(
					`<reassignments>${script(
						'scripted-assignment',
						'java'
					)}</reassignments>`
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
		};

		const typeCode = async (code) => {
			act(() => {
				const editor = $('.CodeMirror').CodeMirror;

				editor.replaceRange(code, {ch: 0, line: 0});
			});

			await flush();
		};

		it('keep the designer when the language is picked after the script was deleted', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments>${script(
						'scripted-assignment',
						'groovy'
					)}</assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await click($('.current-node-data-area .trash-button'));
			await type($('#script-language'), 'java');
			await click(getButton('ADD-SOURCE-CODE'));
			await typeCode('x');

			const doc = await save();

			expect(texts(doc, 'scripted-assignment > script')).toEqual(['x']);
			expect(texts(doc, `scripted-assignment > ${LANGUAGE}`)).toEqual([
				'java',
			]);
		});

		it('keep and show the language of an edited timer reassignment', async () => {
			await openTimer();

			expect($('.sidebar').textContent).toContain('source-code (Java)');

			await click(getButton('script'));
			await typeCode('x');

			const doc = await save();

			expect(texts(doc, 'reassignments script')).toEqual(['xrun']);
			expect(texts(doc, `reassignments ${LANGUAGE}`)).toEqual(['java']);
		});

		const eraseCode = async () => {
			const editor = $('.CodeMirror').CodeMirror;

			while (editor.getValue()) {
				act(() => editor.replaceRange('', {ch: 0, line: 0}, {ch: 1, line: 0}));

				await flush();
			}
		};

		it('leave out an assignment whose script was erased', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments>${script(
						'scripted-assignment',
						'java'
					)}</assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await click($('.current-node-data-area button'));
			await eraseCode();
			await click(getButton('back'));

			expect(getButton('ADD-SOURCE-CODE')).toBeTruthy();
			expect($('#script-language')).toHaveValue('java');
			expect(texts(await save(), 'task > assignments')).toEqual([]);
		});

		it('wait for the script of a timer reassignment that was erased', async () => {
			await openTimer();
			await click(getButton('script'));
			await eraseCode();
			await click(getButton('back'));

			expect(getButton('ADD-SOURCE-CODE')).toBeTruthy();
			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'reassignments script')).toEqual([
				'run',
			]);
		});

		it('leave out a condition script of only spaces', async () => {
			await renderDesigner({
				content: getDefinition('<script>run</script>')
					.replace('<task>', '<condition>')
					.replace('</task>', '</condition>'),
			});

			await clickNode('Review');
			await type($('#nodeScript'), '  ');

			expect(texts(await save(), 'condition > script')).toEqual([]);
		});

		it('keep the action when only spaces are typed', async () => {
			await renderDesigner({
				content: getDefinition(
					`<actions>${getAction('one')}</actions>${ASSIGNED}`
				),
			});

			await clickNode('Review');
			await click(getButton('one'));
			await type($('#script'), '  ');

			expectBlocked(true);

			await type($('#script'), 'run');

			expectBlocked(false);

			await type($('#name'), '  ');

			expectBlocked(true);

			await click(getButton('back'));

			const doc = await save();

			expect(texts(doc, 'action > name')).toEqual(['one']);
			expect(texts(doc, 'action > script')).toEqual(['run']);
		});

		it('delete the script of a timer reassignment, and let it be written again', async () => {
			await openTimer();

			await click($('.current-node-data-area .trash-button'));

			expect(getButton('script')).toBeFalsy();

			await click(getButton('ADD-SOURCE-CODE'));

			expect($('.CodeMirror').CodeMirror.getValue()).toBe('');

			await typeCode('x');

			expect(texts(await save(), 'reassignments script')).toEqual(['x']);
		});

		it('wait for the only reassignment script of a timer that was deleted', async () => {
			await openTimer();

			await click($('.current-node-data-area .trash-button'));

			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'reassignments script')).toEqual([
				'run',
			]);
		});

		it('not assign the task to the creator while a script is missing', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments>${roleId(10)}</assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await type($('#assignment-type'), 'scriptedAssignment');
			await type($('#script-language'), 'java');

			const doc = await save();

			expect(texts(doc, 'task > name')).toEqual(['Review']);
			expect(texts(doc, 'task > assignments')).toEqual([]);
		});

		it('not assign the task to the creator after its script was deleted', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments>${script(
						'scripted-assignment',
						'groovy'
					)}</assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await click($('.current-node-data-area .trash-button'));
			await type($('#script-language'), 'java');

			expect(texts(await save(), 'task > assignments')).toEqual([]);
		});

		it('leave out a recipient whose script is missing', async () => {
			await renderDesigner({
				content: notify({name: 'one', recipients: ''}),
			});

			await openNotifications('one');
			await type($('#recipient-type'), 'scriptedRecipient');
			await type($('#script-language'), 'java');

			expect(getButton('save')).toBeDisabled();

			await click(getButton('back'));

			const doc = await save();

			expect(texts(doc, 'notification > name')).toEqual(['one']);
			expect(texts(doc, 'recipients')).toEqual([]);
		});

		it('leave out a timer recipient whose script is missing', async () => {
			await renderDesigner({
				content: timerNotify({name: 'one', recipients: ''}),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type($('#recipient-type'), 'scriptedRecipient');
			await type($('#script-language'), 'java');

			expect(getButton('save')).toBeDisabled();

			await click(getButton('back'));

			const doc = await save();

			expect(texts(doc, 'timer-notification > name')).toEqual(['one']);
			expect(texts(doc, 'recipients')).toEqual([]);
		});

		const addScriptedTimer = async (index) => {
			await type(byId('action-type')[index], 'reassignments');
			await type(
				byId('reassignment-type')[index],
				'scriptedReassignment'
			);
		};

		const addSourceCode = async (index, code) => {
			await click(
				Array.from(document.querySelectorAll('button')).filter(
					({textContent}) => textContent === 'ADD-SOURCE-CODE'
				)[index]
			);
			await typeCode(code);
			await click($('.sidebar-header button'));
		};

		it('keep a timer script that is written before the duration', async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});

			await clickNode('Review');
			await click(
				Array.from(
					document.querySelectorAll('.sidebar-body button')
				).pop()
			);
			await addScriptedTimer(0);
			await addSourceCode(0, 'x');
			await setDuration(0, '2');
			await type($('#timerName'), 'new');

			expect(texts(await save(), 'reassignments script')).toEqual(['x']);
		});

		it('keep a new timer script next to a finished timer', async () => {
			await openTimer();

			await click(getButton('new-timer'));
			await addScriptedTimer(1);
			await addSourceCode(0, 'x');
			await setDuration(1, '2');
			await type(byId('timerName')[1], 'new');

			expect(texts(await save(), 'reassignments script')).toEqual([
				'run',
				'x',
			]);
		});

		it('keep the script of a finished timer apart from that of an unfinished one before it', async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});

			await clickNode('Review');
			await click(
				Array.from(
					document.querySelectorAll('.sidebar-body button')
				).pop()
			);
			await addScriptedTimer(0);
			await click(getButton('new-timer'));
			await addScriptedTimer(1);
			await setDuration(1, '2');
			await addSourceCode(1, 'second');
			await addSourceCode(0, 'first');
			await setDuration(0, '1');
			await type(byId('timerName')[0], 'first');
			await type(byId('timerName')[1], 'second');

			expect(texts(await save(), 'reassignments script')).toEqual([
				'first',
				'second',
			]);
		});

		it('open scripts in the mode of their language, not as XML', async () => {
			await openTimer();
			await click(getButton('script'));

			const editor = $('.CodeMirror').CodeMirror;

			expect(editor.getOption('mode')).toBe('text/x-groovy');
			expect(editor.getOption('autoCloseTags')).toBe(false);
		});

		it('post the language of a condition picked without a click', async () => {
			await renderDesigner({
				content: getDefinition(ASSIGNED)
					.replace('<task>', '<condition>')
					.replace('</task>', '</condition>')
					.replace(
						ASSIGNED,
						'<script>run</script><script-language>groovy</script-language>'
					),
			});

			await clickNode('Review');
			await type($('#script-language'), 'java');

			expect(texts(await save(), `condition > ${LANGUAGE}`)).toEqual([
				'java',
			]);
		});

		it('post the execution type of an action picked without a click', async () => {
			await renderDesigner({
				content: getDefinition(
					`<actions>${getAction('a0')}</actions>${ASSIGNED}`
				),
			});

			await clickNode('Review');
			await click(getButton('a0'));
			await type($('#execution-type'), 'onExit');

			expect(texts(await save(), 'execution-type')).toEqual(['onExit']);
		});
	});

	describe('not make the creator the assignee', () => {
		const assignments = async () =>
			texts(await save(), 'task > assignments');

		it('when a task without an assignment is clicked', async () => {
			await renderDesigner({content: getDefinition('')});

			await clickNode('Review');

			expect(await assignments()).toEqual([]);
		});

		it('when a task is clicked again after its script was deleted', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments><scripted-assignment>
						<script>run</script>
						<script-language>groovy</script-language>
					</scripted-assignment></assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await click($('.current-node-data-area .trash-button'));
			await clickNode('begin');
			await clickNode('Review');

			expect(await assignments()).toEqual([]);
		});

		it('when the only user is deleted next to an empty section', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments>${emails('a')}</assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await click(getButton('new-section'));
			await click($('.section-buttons-area .delete-button'));

			expect(await assignments()).toEqual([]);
		});

		it('when the only role type is deleted next to an empty section', async () => {
			await renderDesigner({
				content: getDefinition(
					'<assignments><roles><role><role-type>site</role-type><name>Boss</name></role></roles></assignments>'
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await click(getButton('new-section'));
			await click($('.sidebar-body .delete-button'));

			expect(await assignments()).toEqual([]);
		});

		[
			'resourceActions',
			'roleId',
			'roleType',
			'scriptedAssignment',
			'user',
		].forEach((assignmentType) => {
			it(`when ${assignmentType} is picked for an unassigned task but not filled in`, async () => {
				await renderDesigner({content: getDefinition('')});

				await clickNode('Review');
				await click(document.querySelector('[title="new-assignment"]'));
				await type($('#assignment-type'), assignmentType);

				expect(await assignments()).toEqual([]);
			});

			it(`when a role is changed to ${assignmentType} but not filled in`, async () => {
				await renderDesigner({
					content: getDefinition(
						`<assignments>${roleId(10)}</assignments>`
					),
				});

				await clickNode('Review');
				await click($('.current-node-data-area button'));
				await type($('#assignment-type'), assignmentType);

				expect(await assignments()).toEqual([]);
			});
		});

		it('or save resource actions of only spaces', async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await type($('#assignment-type'), 'resourceActions');
			await type($('#resource-actions'), ' ');

			expect(await assignments()).toEqual([]);
		});

		it('or save resource actions of only spaces in a timer', async () => {
			await renderDesigner({
				content: timer(
					'<reassignments><resource-actions><resource-action>VIEW</resource-action></resource-actions></reassignments>'
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type($('#resource-actions'), ' ');

			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'resource-action')).toEqual(['VIEW']);
		});

		it('or keep the old role when its type is typed again', async () => {
			await renderDesigner({
				content: getDefinition(`<assignments>${BOSS}</assignments>`),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await type($('#role-type'), 'si');

			expect($('#role-type')).toHaveValue('si');
			expect($('#role-name')).toHaveValue('');
			expect(await assignments()).toEqual([]);
		});

		it('or keep the old role of a timer when its type is typed again', async () => {
			await renderDesigner({
				content: timer(`<reassignments>${BOSS}</reassignments>`),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type($('#role-type'), 'si');

			expect($('#role-type')).toHaveValue('si');
			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'reassignments name')).toEqual(['Boss']);
		});

		it('unless the asset creator is picked', async () => {
			await renderDesigner({
				content: getDefinition(
					`<assignments>${roleId(10)}</assignments>`
				),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await type($('#assignment-type'), 'user');
			await type($('#assignment-type'), 'assetCreator');

			const doc = await save();

			expect(
				doc.querySelectorAll('task > assignments > user')
			).toHaveLength(1);
			expect(doc.querySelectorAll('task role')).toHaveLength(0);
		});

		['resourceActions', 'roleType', 'user'].forEach((reassignmentType) => {
			it(`when a timer reassignment by ${reassignmentType} is unfinished`, async () => {
				await renderDesigner({
					content: timer(
						`<reassignments>${roleId(10)}</reassignments>`
					),
				});

				await clickNode('Review');
				await click(getButton('Duration: 1 day'));
				await type($('#reassignment-type'), reassignmentType);

				expectBlocked(true);

				await click(getButton('back'));

				expect(texts(await save(), 'reassignments role-id')).toEqual([
					'10',
				]);
			});
		});
	});

	describe('wait for an unfinished recipient', () => {
		const openTimer = async () => {
			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
		};

		const kinds = {
			node: [notify, () => openNotifications('one')],
			timer: [timerNotify, openTimer],
		};

		const fill = {
			role: () => pick('role-name', 'Role B'),
			roleType: async () => {
				await pick('role-type', 'Regular');
				await pick('role-name', 'Role B');
			},
			scriptedRecipient: () => type($('#nodeScript'), 'run'),
			user: async () => {
				await type($('#search'), 'User');

				const getItem = () =>
					Array.from(
						document.querySelectorAll('.dropdown-item')
					).find(({textContent}) => textContent === 'User c');

				await wait(() => expect(getItem()).toBeTruthy());
				await click(getItem());
			},
		};

		const filled = {
			role: 'role-id',
			roleType: 'name',
			scriptedRecipient: 'script',
			user: 'email-address',
		};

		beforeEach(() =>
			mockFetch((url) =>
				url.includes('search=User') ? {items: USERS} : respond(url)
			)
		);

		Object.entries(kinds).forEach(([kind, [getContent, open]]) => {
			Object.keys(fill).forEach((recipientType) => {
				it(`of a ${kind}, changed to ${recipientType}`, async () => {
					await renderDesigner({
						content: getContent({
							name: 'one',
							recipients:
								recipientType === 'role'
									? '<user />'
									: roleId(10),
						}),
					});

					await open();

					expectBlocked(false);

					await type($('#recipient-type'), recipientType);

					expectBlocked(true);

					await fill[recipientType]();

					expectBlocked(false);

					const recipients = (await save()).querySelector(
						'recipients'
					);

					expect(recipients.children).toHaveLength(1);
					expect(
						texts(recipients, filled[recipientType])
					).toEqual([
						{
							role: '20',
							roleType: 'Role B',
							scriptedRecipient: 'run',
							user: 'c@liferay.com',
						}[recipientType],
					]);
				});
			});

			it(`of a ${kind}, unless the asset creator is picked`, async () => {
				await renderDesigner({
					content: getContent({name: 'one', recipients: roleId(10)}),
				});

				await open();
				await type($('#recipient-type'), 'user');
				await type($('#recipient-type'), 'assetCreator');

				expectBlocked(false);

				const doc = await save();

				expect(texts(doc, 'recipients > user')).toEqual(['']);
				expect(texts(doc, 'recipients role')).toEqual([]);
			});

			it(`of a ${kind}, unless the change is left`, async () => {
				await renderDesigner({
					content: getContent({name: 'one', recipients: roleId(10)}),
				});

				await open();
				await type($('#recipient-type'), 'user');
				await click(getButton('back'));

				expectBlocked(false);

				await click(
					getButton(kind === 'node' ? 'one' : 'Duration: 1 day')
				);

				expect($('#recipient-type')).toHaveValue('role');
				expectBlocked(false);
			});

			it(`of a ${kind}, when one of two is filled in or deleted`, async () => {
				await renderDesigner({
					content: getContent({name: 'one'}, {name: 'two'}),
				});

				await clickNode('Review');
				await click(
					getButton(kind === 'node' ? 'one,two' : 'Duration: 1 day')
				);
				await type(byId('recipient-type')[0], 'user');
				await type(byId('recipient-type')[1], 'scriptedRecipient');
				await type($('#nodeScript'), 'run');

				expectBlocked(true);

				await click($('.delete-button'));

				expectBlocked(false);
			});
		});

		it('of each of two timers', async () => {
			const content = timerNotify({name: 'one'});
			const [taskTimer] = content.match(/<task-timer>[^]*<\/task-timer>/);

			await renderDesigner({
				content: content.replace(taskTimer, taskTimer + taskTimer),
			});

			await openTimer();
			await type(byId('recipient-type')[0], 'scriptedRecipient');
			await type(byId('recipient-type')[1], 'roleType');
			await type($('#nodeScript'), 'run');

			expectBlocked(true);
		});

		it('when a user is changed away from and back', async () => {
			await renderDesigner({
				content: notify({name: 'one', recipients: emails('a')}),
			});

			await openNotifications('one');
			await type($('#recipient-type'), 'roleType');
			await type($('#recipient-type'), 'user');

			expect($('#email-address')).toHaveValue('');
			expectBlocked(true);
		});

		it('unless the old role is shown again', async () => {
			await renderDesigner({
				content: notify({name: 'one', recipients: roleId(10)}),
			});

			await openNotifications('one');
			await type($('#recipient-type'), 'user');
			await type($('#recipient-type'), 'role');

			expect($('#role-name')).toHaveValue('Role A');
			expectBlocked(false);
		});

		const SCRIPT =
			'<scripted-recipient><script>run</script><script-language>java</script-language></scripted-recipient>';

		const getScript = async () => {
			const doc = await save();

			return [
				...texts(doc, 'recipients script'),
				...texts(doc, 'recipients script-language'),
				...texts(doc, 'recipients role-id'),
			];
		};

		Object.entries(kinds).forEach(([kind, [getContent, open]]) => {
			it(`of a ${kind}, and keep the old script when it is erased`, async () => {
				await renderDesigner({
					content: getContent({name: 'one', recipients: SCRIPT}),
				});

				await open();
				await type($('#nodeScript'), 'ru');
				await type($('#nodeScript'), 'r');
				await type($('#nodeScript'), ' ');

				expect($('#nodeScript')).toHaveValue(' ');
				expectBlocked(true);

				await type($('#nodeScript'), '');
				await type($('#script-language'), 'python');

				expectBlocked(true);

				await click(getButton('back'));

				expectBlocked(false);

				expect(await getScript()).toEqual(['run', 'java']);
			});

			it(`of a ${kind}, and keep the old role when a new script is erased`, async () => {
				await renderDesigner({
					content: getContent({name: 'one', recipients: roleId(10)}),
				});

				await open();
				await type($('#recipient-type'), 'scriptedRecipient');
				await type($('#nodeScript'), 'run');

				expectBlocked(false);

				await type($('#nodeScript'), '');

				expectBlocked(true);

				await clickNode('finish');

				expectBlocked(false);

				expect(await getScript()).toEqual(['10']);
			});

			it(`of a ${kind}, until a new script is typed`, async () => {
				await renderDesigner({
					content: getContent({name: 'one', recipients: SCRIPT}),
				});

				await open();
				await type($('#nodeScript'), '');
				await type($('#script-language'), 'python');
				await type($('#nodeScript'), 'new');

				expectBlocked(false);

				expect(await getScript()).toEqual(['new', 'python']);
			});
		});

		it('when the script is erased', async () => {
			await renderDesigner({content: notify({name: 'one'})});

			await openNotifications('one');
			await type($('#recipient-type'), 'scriptedRecipient');
			await type($('#nodeScript'), 'run');
			await type($('#nodeScript'), '');

			expectBlocked(true);
		});

		Object.entries(kinds).forEach(([kind, [getContent, open]]) => {
			[
				['user', emails('a'), 'new-section', 'a@liferay.com'],
				['role type', BOSS, 'new-role-type', 'Boss'],
			].forEach(([name, recipients, button, expected]) => {
				it(`of a ${kind}, when its only ${name} is deleted next to an empty section`, async () => {
					await renderDesigner({
						content: getContent({name: 'one', recipients}),
					});

					await open();
					await click(getButton(button));

					expectBlocked(false);

					await click(
						$('.recipient-type-form-group .delete-button')
					);

					expectBlocked(true);

					await click(getButton('back'));

					expectBlocked(false);

					expect(
						texts(
							await save(),
							'recipients email-address, recipients name'
						)
					).toEqual([expected]);
				});
			});

			[
				['role-type', ''],
				['role-name', ''],
				['role-name', ' '],
			].forEach(([id, value]) => {
				it(`of a ${kind}, when the ${id} becomes '${value}'`, async () => {
					await renderDesigner({
						content: getContent({name: 'one', recipients: BOSS}),
					});

					await open();
					await type($(`#${id}`), value);

					expectBlocked(true);

					await pick('role-type', 'Regular');
					await pick('role-name', 'Role B');

					expectBlocked(false);

					expect(texts(await save(), 'recipients name')).toEqual([
						'Role B',
					]);
				});
			});
		});

		it('unless the notifications are deleted', async () => {
			await renderDesigner({content: notify({name: 'one'})});

			await openNotifications('one');
			await type($('#recipient-type'), 'role');
			await click($('.sidebar-header .trash-button'));
			await wait(() => expect($('[title="delete"]')).toBeTruthy());
			await click($('[title="delete"]'));

			expectBlocked(false);
		});

		[
			'<user />',
			roleId(10),
			roleId(99),
			emails('gone'),
			BOSS,
			'<scripted-recipient><script></script><script-language>groovy</script-language></scripted-recipient>',
			'<assignees />',
			'',
		].forEach((recipients) => {
			it(`but not for a stored one: ${recipients}`, async () => {
				await renderDesigner({
					content: notify({name: 'one', recipients}),
				});

				await openNotifications('one');

				expectBlocked(false);
			});
		});
	});

	describe('for the resource actions of a timer', () => {
		const resourceAction = (name) =>
			`<resource-actions><resource-action>${name}</resource-action></resource-actions>`;

		const openTimer = async (reassignment) => {
			await renderDesigner({
				content: timer(
					`<reassignments>${reassignment}</reassignments>`
				).replace(
					ASSIGNED,
					`<assignments>${resourceAction('UPDATE')}</assignments>`
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
		};

		it('not show those of the task, and store what is typed', async () => {
			await openTimer(roleId(10));
			await type($('#reassignment-type'), 'resourceActions');

			expect($('#resource-actions')).toHaveValue('');

			await type($('#resource-actions'), 'DELETE');

			expect(
				texts(await save(), 'reassignments resource-action')
			).toEqual(['DELETE']);
		});

		it('show the stored ones', async () => {
			await openTimer(resourceAction('VIEW'));

			expect($('#resource-actions')).toHaveValue('VIEW');
		});
	});

	describe('for default transitions', () => {
		const TWO = getDefinition(ASSIGNED).replace(
			'<transition><name>done</name><target>finish</target><default>true</default></transition>',
			`<transition><name>done</name><target>finish</target><default>true</default></transition>
			<transition><name>again</name><target>begin</target><default>false</default></transition>`
		);

		beforeEach(mockNodeSize);

		const getDefaults = (doc) => texts(doc, 'task transition > default');

		it('make another one the default when the default is deleted', async () => {
			await renderDesigner({content: TWO});

			await clickEdge('done');
			await click($('.sidebar-header .trash-button'));
			await wait(() => expect($('.modal .btn-danger')).toBeTruthy());
			await click($('.modal .btn-danger'));

			expect(getDefaults(await save())).toEqual(['true']);
		});

		it('not switch off the only default, but let another one take over', async () => {
			await renderDesigner({content: TWO});

			await clickEdge('done');

			expect($('#toggleDefault').disabled).toBe(true);

			await clickEdge('again');

			expect($('#toggleDefault').disabled).toBe(false);

			await click($('#toggleDefault'));

			expect(getDefaults(await save())).toEqual(['false', 'true']);
		});
	});

	describe('for several recipients of a notification', () => {
		const add = (content, recipients) =>
			content.replace('<recipients><user /></recipients>', recipients);

		const RECIPIENTS = `<recipients receptionType="cc">${emails(
			'a'
		)}</recipients><recipients>${BOSS}</recipients><recipients receptionType="bcc">${roleId(
			10
		)}</recipients>`;

		const getRecipients = (doc) =>
			Array.from(doc.querySelectorAll('recipients')).map((element) => [
				element.getAttribute('receptionType'),
				element.textContent.replace(/\s/g, ''),
			]);

		const STORED = [
			['cc', 'a@liferay.com'],
			[null, 'regularBoss'],
			['bcc', '10'],
		];

		const kinds = {
			node: [notify, 'one,two', 'one'],
			timer: [timerNotify, 'Duration: 1 day', 'Duration: 1 day'],
		};

		Object.entries(kinds).forEach(([kind, [getContent, both, single]]) => {
			it(`of a ${kind}, keep how each of them is notified`, async () => {
				await renderDesigner({
					content: add(
						getContent({name: 'one'}, {name: 'two'}),
						RECIPIENTS
					),
				});

				await clickNode('Review');
				await click(getButton(both));

				expect(getRecipients(await save())).toEqual([
					...STORED,
					[null, ''],
				]);
			});

			it(`of a ${kind}, keep them when another notification is deleted`, async () => {
				await renderDesigner({
					content: add(
						getContent({name: 'one'}, {name: 'two'}),
						RECIPIENTS
					),
				});

				await clickNode('Review');
				await click(getButton(both));
				await click(
					Array.from(
						document.querySelectorAll('.delete-button')
					).pop()
				);

				expect(getRecipients(await save())).toEqual(STORED);
			});

			it(`of a ${kind}, only replace the one that is shown`, async () => {
				await renderDesigner({
					content: add(getContent({name: 'one'}), RECIPIENTS),
				});

				await clickNode('Review');
				await click(getButton(single));
				await type($('#recipient-type'), 'assetCreator');

				expect(getRecipients(await save())).toEqual([
					['cc', ''],
					...STORED.slice(1),
				]);
			});
		});
	});

	describe('for another node of the same type', () => {
		it('show and change its own script', async () => {
			const condition = (name, target) =>
				`<condition><name>${name}</name><metadata><![CDATA[{"xy": [${
					name === 'c1' ? 0 : 400
				}, 200]}]]></metadata><script>script of ${name}</script><script-language>groovy</script-language><transitions><transition><name>yes</name><target>${target}</target><default>true</default></transition></transitions></condition>`;

			await renderDesigner({
				content: getDefinition(ASSIGNED)
					.replace(
						/<task>[^]*<\/task>/,
						condition('c1', 'c2') + condition('c2', 'finish')
					)
					.replace('Review', 'c1'),
			});

			await clickNode('c1');
			await clickNode('c2');

			expect($('#nodeScript')).toHaveValue('script of c2');

			await type($('#nodeScript'), 'new');

			expect(texts(await save(), 'condition > script')).toEqual([
				'script of c1',
				'new',
			]);
		});

		it('show its own timers, not an open panel', async () => {
			const content = timer(
				`<timer-action><name>x</name><script>y</script><script-language>groovy</script-language></timer-action>`
			);
			const [task] = content.match(/<task>[^]*<\/task>/);

			await renderDesigner({
				content: content.replace(
					task,
					task +
						task
							.replace('Review', 'Other')
							.replace('[0, 200]', '[400, 200]')
							.replace('<duration>1<', '<duration>7<')
				),
			});

			await clickNode('Review');

			expect(getButton('Duration: 1 day')).toBeTruthy();

			await clickNode('Other');

			expect(getButton('Duration: 7 day')).toBeTruthy();

			await click(getButton('Duration: 7 day'));
			await clickNode('Review');

			expect(getButton('Duration: 1 day')).toBeTruthy();
			expect($('#timerName')).toBeFalsy();
		});

		it('keep the name field while a name is typed', async () => {
			await renderDesigner({content: getDefinition(ASSIGNED)});

			await clickNode('Review');

			const input = $('#workflowDefinitionBaseNodeName');

			for (const name of ['Review 2', 'Review 23']) {
				fireEvent.change(input, {target: {value: name}});

				await flush();

				expect($('#workflowDefinitionBaseNodeName')).toBe(input);
			}

			expect(texts(await save(), 'task > name')).toEqual(['Review 23']);
		});
	});

	describe('wait for the required fields', () => {
		const ACTION =
			'<timer-action><name>x</name><script>y</script><script-language>groovy</script-language></timer-action>';

		const openTimer = async () => {
			await renderDesigner({content: timer(ACTION)});
			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
		};

		const addTimer = async () => {
			await openTimer();
			await click(getButton('new-timer'));

			expectBlocked(false);

			await type(byId('name')[1], 'z');

			expectBlocked(true);

			await type(byId('type')[1], 'groovy');
			await type(byId('script')[1], 'z');
		};

		it('of a new timer without a duration', async () => {
			await addTimer();
			await type(byId('timerName')[1], 'escalate');

			expectBlocked(true);
			expect(document.querySelectorAll('.has-error')).toHaveLength(1);

			await setDuration(2, '2');

			expectBlocked(false);

			expect(texts(await save(), 'task-timer > name')).toEqual([
				'timer',
				'escalate',
			]);
		});

		it('of a new timer without a name', async () => {
			await addTimer();
			await setDuration(2, '2');

			expectBlocked(true);

			await type(byId('timerName')[1], 'escalate');

			expectBlocked(false);
		});

		['', '9'].forEach((recurrence) =>
			it(`of a timer whose ${
				recurrence ? 'recurrence' : 'duration'
			} is emptied, and keep the old one`, async () => {
				await renderDesigner({
					content: timer(
						ACTION,
						recurrence &&
							`<recurrence><duration>${recurrence}</duration><scale>day</scale></recurrence>`
					),
				});

				await clickNode('Review');
				await click($('.current-node-data-area.mb-3 button'));
				await setDuration(recurrence ? 1 : 0, '');

				expectBlocked(true);

				await click(getButton('back'));

				expectBlocked(false);

				expect(texts(await save(), 'duration')).toEqual(
					['1', recurrence].filter(Boolean)
				);
			})
		);

		it('of a timer whose name is emptied, and keep the old one', async () => {
			await openTimer();
			await type($('#timerName'), '');

			expectBlocked(true);

			await click(getButton('back'));

			expect(texts(await save(), 'task-timer > name')).toEqual(['timer']);
		});

		it('of an action whose type is changed next to a finished one', async () => {
			await renderDesigner({
				content: timer(
					ACTION +
						'<timer-notification><name>n0</name><template>t</template><template-language>text</template-language><notification-type>email</notification-type><recipients><user /></recipients></timer-notification>'
				),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
			await type(byId('action-type')[1], 'timerActions');

			expectBlocked(true);

			await click(getButton('back'));
			await click(getButton('Duration: 1 day'));

			expectBlocked(false);

			await type(byId('action-type')[0], 'timerNotifications');

			expectBlocked(true);
		});

		[
			'<user />',
			roleId(10),
			BOSS,
			emails('a', 'gone'),
			'<resource-actions><resource-action>VIEW</resource-action></resource-actions>',
			'<scripted-assignment><script>run</script><script-language>groovy</script-language></scripted-assignment>',
		].forEach((reassignment) =>
			it(`but not of a stored timer that is only opened: ${reassignment}`, async () => {
				await renderDesigner({
					content: timer(
						`<reassignments>${reassignment}</reassignments>`
					),
				});

				await clickNode('Review');
				await click(getButton('Duration: 1 day'));

				expectBlocked(false);
			})
		);

		it('of an action whose language is changed, and keep the old one', async () => {
			await renderDesigner({
				content: getDefinition(
					`<actions>${getAction('one')}</actions>${ASSIGNED}`
				),
			});

			await clickNode('Review');
			await click(getButton('one'));

			expectBlocked(false);

			await type($('#type'), 'java');

			expectBlocked(true);

			await click(getButton('back'));

			expectBlocked(false);

			const doc = await save();

			expect(texts(doc, 'action > script')).toEqual(['run']);
			expect(texts(doc, 'action > script-language')).toEqual(['groovy']);
		});

		Object.entries({
			node: [notify, 'one'],
			timer: [timerNotify, 'Duration: 1 day'],
		}).forEach(([kind, [getContent, button]]) =>
			['notificationName', 'template'].forEach((id) =>
				it(`of a notification of a ${kind} whose ${id} is emptied`, async () => {
					await renderDesigner({content: getContent({name: 'one'})});

					await clickNode('Review');
					await click(getButton(button));

					expectBlocked(false);

					await type($(`#${id}`), '');

					expectBlocked(true);

					await type($(`#${id}`), 'new');

					expectBlocked(false);
				})
			)
		);

		Object.entries({
			node: [notify, 'one'],
			timer: [timerNotify, 'Duration: 1 day'],
		}).forEach(([kind, [getContent, button]]) =>
			it(`of a notification of a ${kind} without a type`, async () => {
				await renderDesigner({content: getContent({name: 'one'})});

				await clickNode('Review');
				await click(getButton(button));

				expectBlocked(false);

				await click(
					$('.sidebar [aria-label="Clear"], .sidebar .label .close')
				);

				expectBlocked(true);
			})
		);
	});

	describe('for the priority of an action', () => {
		const PRIORITY = getAction('one').replace(
			'<execution-type>',
			'<priority>3</priority><execution-type>'
		);

		['node', 'timer'].forEach((kind) =>
			it(`of a ${kind}, post none or a whole number`, async () => {
				await renderDesigner({
					content:
						kind === 'node'
							? getDefinition(
									`<actions>${PRIORITY}</actions>${ASSIGNED}`
							  )
							: timer(
									PRIORITY.replace(
										/<(\/?)action>/g,
										'<$1timer-action>'
									).replace(
										'<execution-type>onEntry</execution-type>',
										''
									)
							  ),
				});

				const button = kind === 'node' ? 'one' : 'Duration: 1 day';

				await clickNode('Review');
				await click(getButton(button));
				await type($('#priority'), '2.5');

				expect($('#priority')).toHaveValue(2);

				await type($('#priority'), '');
				await click(getButton('back'));
				await click(getButton(button));

				expect($('#priority')).toHaveValue(null);
				expect(texts(await save(), 'priority')).toEqual([]);
			})
		);
	});

	describe('for a list of resource actions', () => {
		const LIST =
			'<resource-actions><resource-action>UPDATE</resource-action><resource-action>VIEW</resource-action></resource-actions>';

		it('post each one, and show them again', async () => {
			await renderDesigner({
				content: getDefinition(`<assignments>${LIST}</assignments>`),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));

			expect($('#resource-actions')).toHaveValue('UPDATE, VIEW');

			await type($('#resource-actions'), 'ADD,DELETE , ');

			expect(texts(await save(), 'resource-action')).toEqual([
				'ADD',
				'DELETE',
			]);
		});

		it('leave out one of only commas', async () => {
			await renderDesigner({
				content: getDefinition(`<assignments>${LIST}</assignments>`),
			});

			await clickNode('Review');
			await click($('.current-node-data-area button'));
			await type($('#resource-actions'), ' , ');

			expect(texts(await save(), 'assignments')).toEqual([]);
		});

		it('in a timer, post each one, and show them again', async () => {
			await renderDesigner({
				content: timer(`<reassignments>${LIST}</reassignments>`),
			});

			await clickNode('Review');
			await click(getButton('Duration: 1 day'));

			expect($('#resource-actions')).toHaveValue('UPDATE, VIEW');

			await type($('#resource-actions'), 'ADD, DELETE');

			expect(texts(await save(), 'resource-action')).toEqual([
				'ADD',
				'DELETE',
			]);
		});
	});

	it('ignore a file that is dropped on the diagram', async () => {
		await renderDesigner({content: getDefinition(ASSIGNED)});

		const fire = (eventName) => {
			const event = createEvent[eventName]($('.react-flow'));

			Object.defineProperty(event, 'dataTransfer', {
				value: {getData: () => ''},
			});

			fireEvent($('.react-flow'), event);

			// Otherwise the browser leaves the page to open the file.

			expect(event.defaultPrevented).toBe(true);
		};

		fire('dragOver');
		fire('drop');

		await drop('task', 900);

		expect(getNodeLabels()).toHaveLength(4);

		fire('dragOver');
		fire('drop');

		await flush();

		expect(getNodeLabels()).toHaveLength(4);
	});

	it('not offer to delete the task while its script is open', async () => {
		await renderDesigner({
			content: getDefinition(
				'<assignments><scripted-assignment><script>run</script><script-language>groovy</script-language></scripted-assignment></assignments>'
			),
		});

		await clickNode('Review');
		await click($('.current-node-data-area button'));
		await click($('.current-node-data-area button'));

		expect($('.sidebar .title').textContent).toBe('scripted-assignment');

		// jsdom does not know :focus-within, which is used for the key.

		const querySelectorAll = document.querySelectorAll.bind(document);

		const spy = jest
			.spyOn(document, 'querySelectorAll')
			.mockImplementation((selector) =>
				selector.includes(':focus-within')
					? []
					: querySelectorAll(selector)
			);

		const pressDelete = async () => {
			fireEvent.keyDown(document.body, {key: 'Delete'});

			await new Promise((resolve) => setTimeout(resolve, 200));
		};

		await pressDelete();

		expect($('.modal')).toBeFalsy();

		await clickNode('finish');
		await pressDelete();

		expect($('.modal')).toBeTruthy();

		spy.mockRestore();
	});

	[
		['below', /$^/, ''],
		['beside', '[0, 400]', '[600, 200]'],
	].forEach(([place, position, newPosition]) =>
		it(`draw transitions to the same node ${place} it apart`, async () => {
			mockNodeSize();

			await renderDesigner({
				content: getDefinition(ASSIGNED)
					.replace(
						/(<transition><name>)done(<\/name>[^]*?<default>)true(<\/default><\/transition>)/,
						'$&$1reject$2false$3'
					)
					.replace(position, newPosition),
			});

			const paths = Array.from(
				document.querySelectorAll('.react-flow__edge-path')
			).map((path) => path.getAttribute('d'));

			expect(paths).toHaveLength(3);
			expect(new Set(paths).size).toBe(3);

			const starts = paths
				.slice(1)
				.map((path) => path.match(/M([-\d.]+),([-\d.]+)/).slice(1));

			// The ends move along the side of the node that they touch.

			expect([
				starts[0][0] === starts[1][0],
				starts[0][1] === starts[1][1],
			]).toEqual(place === 'below' ? [false, true] : [true, false]);

			await clickEdge('done');

			expect(texts(await save(), 'task > transitions name')).toEqual([
				'done',
				'reject',
			]);
		})
	);

	describe('ask before unfinished input is lost', () => {
		const ACTION =
			'<timer-action><name>x</name><script>y</script><script-language>groovy</script-language></timer-action>';

		const openTimers = async (content = ACTION) => {
			await renderDesigner({content: timer(content)});
			await clickNode('Review');
			await click(getButton('Duration: 1 day'));
		};

		Object.entries({
			'another node is clicked': () => clickNode('finish'),
			'back is clicked': () => click(getButton('back')),
			'a transition is drawn': async () => {
				connect('begin', 'finish');

				await flush();
			},
			'the transition is clicked': () => clickEdge('done'),
		}).forEach(([name, leave]) =>
			it(`when ${name}`, async () => {
				mockNodeSize();

				await openTimers();
				await click(getButton('new-timer'));
				await type(byId('timerName')[1], 'escalate');

				window.confirm.mockReturnValue(false);

				const labels = getEdgeLabels();

				await leave();

				expect(getEdgeLabels()).toEqual(labels);
				expect(window.confirm).toHaveBeenCalledTimes(1);
				expect(byId('timerName')[1]).toHaveValue('escalate');
				expectBlocked(true);

				window.confirm.mockReturnValue(true);

				await leave();

				expect(window.confirm).toHaveBeenCalledTimes(2);
				expect($('#timerName')).toBeFalsy();
				expectBlocked(false);
			})
		);

		const confirmDelete = async () => {
			await click($('.sidebar-header .trash-button'));
			await wait(() => expect($('.modal .btn-danger')).toBeTruthy());
			await click($('.modal .btn-danger'));
		};

		it('but not again when the timers are deleted', async () => {
			window.confirm.mockReturnValue(false);

			await openTimers();
			await click(getButton('new-timer'));
			await type(byId('timerName')[1], 'escalate');
			await confirmDelete();

			expect(window.confirm).not.toHaveBeenCalled();
			expect($('#timerName')).toBeFalsy();
			expectBlocked(false);
			expect(texts(await save(), 'task-timer')).toEqual([]);
		});

		it('but not again when the node is deleted', async () => {
			window.confirm.mockReturnValue(false);

			await renderDesigner({content: timer(ACTION)});
			await clickNode('Review');
			await type($('#workflowDefinitionBaseNodeName'), '');

			expectBlocked(true);

			await confirmDelete();

			expect(window.confirm).not.toHaveBeenCalled();
			expect($('#workflowDefinitionBaseNodeName')).toBeFalsy();
			expect(getNodeLabels()).not.toContain('Review');
			expectBlocked(false);
		});

		it('but not when nothing is lost', async () => {
			await openTimers(
				'<reassignments><scripted-assignment><script>run</script><script-language>groovy</script-language></scripted-assignment></reassignments>'
			);

			await click(getButton('back'));
			await click(getButton('Duration: 1 day'));
			await type($('#timerName'), '');

			expectBlocked(true);

			// The timer stays open behind its script and when its node is clicked.

			await click(getButton('script'));
			await click(getButton('back'));
			await clickNode('Review');

			expect($('#timerName')).toHaveValue('');
			expect(window.confirm).not.toHaveBeenCalled();
		});
	});
});
