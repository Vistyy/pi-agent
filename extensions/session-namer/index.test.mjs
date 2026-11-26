import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import test from 'node:test';
import sessionNamer from './index.ts';

function session({ mode = 'tui', branch = [], complete, exec }) {
	const events = new Map(), commands = new Map();
	let title;
	const ctx = { mode, sessionManager: { getBranch: () => branch }, modelRegistry: { find: () => ({}), complete } };
	sessionNamer({
		on: (event, handler) => events.set(event, handler), registerCommand: (name, command) => commands.set(name, command),
		getSettings: () => ({ sessionNamer: { model: 'local/fixture', thinking: 'low' } }),
		getSessionName: () => title, setSessionName: value => { title = value; }, exec,
		appendEntry: (customType, data) => branch.push({ type: 'custom', customType, data }),
	});
	return { start: () => events.get('session_start')({}, ctx), settle: () => events.get('agent_settled')({}, ctx),
		rename: text => commands.get('rename').handler(text, ctx), get title() { return title; } };
}

const response = value => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });

test('a late model response cannot overwrite a manual name', async () => {
	const pending = Promise.withResolvers();
	let calls = 0;
	const author = session({ complete: () => { calls++; return pending.promise; }, exec: async () => ({ code: 1 }) });
	await author.start(); author.settle();
	await author.rename('Retain this name');
	pending.resolve(response({ session: 'Old model result', tab: 'Old tab' }));
	await tick(); author.settle();
	assert.equal(author.title, 'Retain this name');
	assert.equal(calls, 1);
});

test('a headless review cannot start a naming request or restore a saved tab name', async t => {
	t.mock.property(process, 'env', { ...process.env, HERDR_ENV: '1' });
	const branch = [{ type: 'custom', customType: 'resource-rename', data: { tabName: 'Prior tab' } }];
	let calls = 0;
	const reviewer = session({ mode: 'print', branch, complete: () => { calls++; return response({ keep: true }); }, exec: async () => { calls++; return { code: 1 }; } });
	await reviewer.start(); reviewer.settle(); await reviewer.rename('Wrong tab'); await reviewer.rename('');
	assert.equal(reviewer.title, undefined);
	assert.equal(calls, 0);
});
