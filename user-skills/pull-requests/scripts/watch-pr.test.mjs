import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const exec = promisify(execFile);
const cli = fileURLToPath(new URL('./watch-pr.mjs', import.meta.url));

// Fake the external gh and az processes, not observer functions. Fail on any mutation.
const fakeGh = `#!/usr/bin/env node
const fs = require('node:fs');
const fixture = JSON.parse(fs.readFileSync(process.env.WATCH_FIXTURE, 'utf8'));
const argv = process.argv.slice(2);
fs.appendFileSync(process.env.WATCH_CALLS, JSON.stringify(argv)+'\\n');
const rules = argv.length === 2 && (argv[1] ?? '').startsWith('repos/example/repo/rules/branches/');
const az = require('node:path').basename(process.argv[1]) === 'az';
if (az ? argv[0] !== 'rest' || argv.some(a => /^--method$|^-m$/.test(a)) : argv[0] !== 'api' || (argv[1] !== 'graphql' && !rules) || argv.some(a => a.includes('mutation'))) process.exit(99);
const fields = Object.fromEntries(argv.filter(a => a.includes('=')).map(a => {const n=a.indexOf('=');return [a.slice(0,n),a.slice(n+1)];}));
if (fixture.hang) { fs.writeFileSync(process.env.WATCH_PID, String(process.pid)); process.on('SIGTERM',()=>{}); setInterval(()=>{},1000); }
else if (fixture.error) { console.error('access unavailable'); process.exit(1); }
else if (fixture.malformed) { console.log('not JSON'); }
else if (az) {
 const url = argv[argv.indexOf('--url') + 1];
 if (url.includes('/timeline')) console.log(JSON.stringify({ records: fixture.timelines?.[url.split('/builds/')[1].split('/')[0]] ?? [] }));
 else if (url.includes('definitions=')) { const id = fixture.latestSucceeded?.[url.match(/definitions=(\\d+)/)[1]]; console.log(JSON.stringify({ value: id ? [{ id }] : [] })); }
 else { const id = url.split('/builds/')[1].split('?')[0]; console.log(JSON.stringify({ id: Number(id), definition: { id: fixture.definitions?.[id] ?? 0 } })); }
}
else if (rules) {
 console.log(JSON.stringify((fixture.required ?? []).length ? [{ type: 'required_status_checks', parameters: { required_status_checks: fixture.required.map(context => ({ context })) } }] : []));
}
else if (fields.query.includes('compare(')) {
 console.log(JSON.stringify({ data: { repository: { ref: { compare: { behindBy: fixture.behindBy ?? 0 } } } } }));
}
else {
 let state=fs.existsSync(process.env.WATCH_STATE)?JSON.parse(fs.readFileSync(process.env.WATCH_STATE,'utf8')):{facts:0};
 let pr=Number(fields.pr), query=fields.query, pullRequest;
 const facts={number:pr,url:'https://github.com/example/repo/pull/'+pr,state:'OPEN',isDraft:false,
 headRefOid:'head-a',baseRefOid:'base-a',headRefName:'feature',baseRefName:'main',baseRef:{target:{oid:'base-tip-a'}},
 mergeable:'MERGEABLE',mergeStateStatus:'CLEAN',reviewDecision:'APPROVED',reviewRequests:{nodes:[]},...fixture.facts,...(fixture.perPr?.[pr]??{})};
 if(query.includes('reviewThreads')) {
  const nodes=fixture.threadPages?.[fields.after??'first']??fixture.threads??[];
  const next=fixture.threadPages&&fields.after===undefined?'second':null;
  pullRequest={reviewThreads:{nodes,pageInfo:{hasNextPage:next!==null,endCursor:next}}};
 } else if(query.includes('statusCheckRollup')) {
  const pending=fixture.pending || (fixture.transition && state.facts<=2);
  const nodes=fixture.checkPages?.[fields.after??'first']??fixture.checks??[{__typename:'CheckRun',name:'build',status:pending?'IN_PROGRESS':'COMPLETED',conclusion:pending?null:'SUCCESS',detailsUrl:'https://ci.example/build'}];
  const next=fixture.checkPages&&fields.after===undefined?'second':null;
  const rollup=fixture.empty?null:{state:pending?'PENDING':fixture.rollup??'SUCCESS',contexts:{nodes,pageInfo:{hasNextPage:next!==null,endCursor:next}}};
  pullRequest={commits:{nodes:[{commit:{oid:facts.headRefOid,statusCheckRollup:rollup}}]}};
 } else {
  state.facts++;
  if(fixture.changeBase && state.facts>1) facts.baseRef.target.oid='base-tip-b';
  if(fixture.changeHead && state.facts>1) facts.headRefOid='head-b';
  if(fixture.changeEarlier && pr===1 && state.facts>2) facts.headRefOid='head-b';
  pullRequest=facts;
 }
 fs.writeFileSync(process.env.WATCH_STATE,JSON.stringify(state));
 console.log(JSON.stringify({data:{repository:{pullRequest}}}));
}
`;
async function harness(t, fixture) {
  const dir = await mkdtemp(join(tmpdir(), 'watch-pr-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const tool of ['gh', 'az']) await writeFile(join(dir, tool), fakeGh, { mode: 0o755 });
  await writeFile(join(dir, 'fixture.json'), JSON.stringify(fixture));
  const env = { ...process.env, PATH: `${dir}:${process.env.PATH}`, WATCH_FIXTURE: join(dir, 'fixture.json'),
    WATCH_CALLS: join(dir, 'calls.jsonl'), WATCH_STATE: join(dir, 'state.json'), WATCH_PID: join(dir, 'pid') };
  return {
    dir, env,
    async run(mode = 'wait', extra = []) {
      let result;
      try { result = { ...await exec(process.execPath, [cli, mode, '--repo', 'example/repo', '--pr', '1', '--timeout', '5', '--interval', '0.01', ...extra], { env, timeout: 10000 }), code: 0 }; }
      catch (error) { result = { stdout: error.stdout, stderr: error.stderr, code: error.code }; }
      const lines = result.stdout.trim().split('\n');
      assert.equal(lines.length, 1, 'Only the terminal result goes to stdout.');
      const value = JSON.parse(lines[0]);
      return { ...result, value };
    },
  };
}
const unresolved = { id: 'thread-101', isResolved: false, comments: { totalCount: 1, nodes: [
  { url: 'https://github.com/example/repo/pull/1#discussion_r101', body: 'Check the null input.', path: 'src/a.js', line: 5, author: { login: 'reviewer' } },
] } };

test('ready output preserves current head, associated base and live base tip', async t => {
  const h = await harness(t, {}), r = await h.run();
  assert.equal(r.code, 0); assert.equal(r.value.kind, 'READY');
  assert.deepEqual(r.value.rows[0].revision, { head: 'head-a', base: 'base-a', baseTip: 'base-tip-a', headBranch: 'feature', baseBranch: 'main' });
  assert.deepEqual(r.value.rows[0].checks, [{ name: 'build', state: 'SUCCESS', url: 'https://ci.example/build', bucket: 'pass' }]);
});
test('status reports attention without becoming a watch', async t => {
  const h = await harness(t, { threads: [unresolved] }), r = await h.run('status');
  assert.equal(r.code, 0); assert.equal(r.value.kind, 'STATUS'); assert.equal(r.value.assessment, 'ATTENTION');
  assert.deepEqual(r.value.rows[0].reasons, ['unresolved-threads']);
  assert.equal(r.value.rows[0].threads[0].excerpt, 'Check the null input.');
});
test('required reviews, conflicts, drafts and GitHub blockage are not ready', async t => {
  for (const [facts, reason] of [
    [{ reviewDecision: 'REVIEW_REQUIRED' }, 'required-review'],
    [{ mergeable: 'CONFLICTING', mergeStateStatus: 'DIRTY' }, 'conflicts'],
    [{ isDraft: true, mergeStateStatus: 'DRAFT' }, 'draft'],
    [{ mergeStateStatus: 'BLOCKED' }, 'github-blocked'],
    [{ reviewDecision: 'CHANGES_REQUESTED' }, 'changes-requested'],
  ]) {
    const h = await harness(t, { facts }), r = await h.run();
    assert.equal(r.code, 2); assert.equal(r.value.kind, 'ATTENTION'); assert.ok(r.value.rows[0].reasons.includes(reason));
  }
});
test('pagination exposes the 101st thread and later failing check', async t => {
  const h = await harness(t, { threadPages: { first: Array.from({ length: 100 }, (_, i) => ({ id: String(i), isResolved: true })), second: [unresolved] },
    checkPages: { first: [{ __typename: 'StatusContext', context: 'lint', state: 'SUCCESS', targetUrl: 'https://ci.example/lint' }],
      second: [{ __typename: 'CheckRun', name: 'integration', status: 'COMPLETED', conclusion: 'FAILURE', detailsUrl: 'https://ci.example/integration' }] } });
  const r = await h.run();
  assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['unresolved-threads', 'failing-checks']);
  assert.equal(r.value.rows[0].threads[0].id, 'thread-101'); assert.equal(r.value.rows[0].checks[1].name, 'integration');
});
test('wait handles pending checks internally and emits only the final ready snapshot', async t => {
  const h = await harness(t, { transition: true }), r = await h.run();
  assert.equal(r.code, 0); assert.equal(r.value.kind, 'READY'); assert.equal(r.value.rows[0].checks[0].state, 'SUCCESS');
});
test('pending Code Review Gate has no special bypass', async t => {
  const h = await harness(t, { checks: [{ __typename: 'CheckRun', name: 'Code Review Gate', status: 'IN_PROGRESS', conclusion: null, detailsUrl: null }] });
  const r = await h.run('wait', ['--timeout', '1']);
  assert.equal(r.code, 4); assert.equal(r.value.kind, 'TIMEOUT'); assert.equal(r.value.rows[0].kind, 'WAITING');
});
test('unknown readiness waits rather than claiming success', async t => {
  const h = await harness(t, { facts: { mergeable: 'UNKNOWN', mergeStateStatus: 'UNKNOWN' } });
  const r = await h.run('wait', ['--timeout', '1']);
  assert.equal(r.code, 4); assert.deepEqual(r.value.rows[0].reasons, ['unknown-readiness']);
});
test('failed aggregate status blocks readiness even when visible checks passed', async t => {
  const h = await harness(t, { rollup: 'FAILURE' }), r = await h.run();
  assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['failing-checks']);
  assert.equal(r.value.rows[0].checks[0].bucket, 'pass');
});
test('neutral and skipped checks stay distinguishable, cancelled checks require attention', async t => {
  for (const [conclusion, bucket, code] of [['NEUTRAL', 'skipping', 0], ['SKIPPED', 'skipping', 0], ['CANCELLED', 'fail', 2]]) {
    const h = await harness(t, { checks: [{ __typename: 'CheckRun', name: 'optional', status: 'COMPLETED', conclusion, detailsUrl: null }] });
    const r = await h.run();
    assert.equal(r.code, code); assert.equal(r.value.rows[0].checks[0].state, conclusion);
    assert.equal(r.value.rows[0].checks[0].bucket, bucket);
  }
});
test('moving head or base tip invalidates the collected evidence', async t => {
  for (const fixture of [{ changeHead: true }, { changeBase: true }]) {
    const h = await harness(t, fixture), r = await h.run();
    assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['revisions-changed-during-read']);
    assert.equal(r.value.rows[0].checks, undefined);
  }
});
test('earlier PR changes during multi-PR collection cannot produce a ready stack', async t => {
  const h = await harness(t, { changeEarlier: true }), r = await h.run('wait', ['--pr', '2']);
  assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['revisions-changed-during-read']);
  assert.equal(r.value.rows[1].pr, 2);
});
test('no visible checks can be ready only with positive GitHub readiness', async t => {
  const h = await harness(t, { empty: true, facts: { reviewDecision: null } }), r = await h.run();
  assert.equal(r.code, 0); assert.deepEqual(r.value.rows[0].checks, []); assert.equal(r.value.rows[0].rollup, null);
});
test('merged and closed PRs end the watch without claiming readiness', async t => {
  for (const state of ['MERGED', 'CLOSED']) {
    const h = await harness(t, { facts: { state } }), r = await h.run();
    assert.equal(r.code, 5); assert.equal(r.value.kind, 'ENDED'); assert.deepEqual(r.value.rows[0].reasons, [state.toLowerCase()]);
  }
});
test('API errors and malformed responses are explicit failures', async t => {
  for (const fixture of [{ error: true }, { malformed: true }, { facts: { mergeable: 'FUTURE_VALUE' } }]) {
    const h = await harness(t, fixture), r = await h.run();
    assert.equal(r.code, 3); assert.equal(r.value.kind, 'ERROR'); assert.ok(r.value.error.length);
  }
});
test('a hanging gh process is killed at the deadline', async t => {
  const h = await harness(t, { hang: true }), start = performance.now();
  const r = await h.run('wait', ['--timeout', '0.3']);
  assert.equal(r.code, 4); assert.equal(r.value.kind, 'TIMEOUT'); assert.ok(performance.now() - start < 2000);
  const pid = Number(await readFile(join(h.dir, 'pid'), 'utf8'));
  assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
});
test('interrupting the observer terminates its owned gh process', { timeout: 3000 }, async t => {
  const h = await harness(t, { hang: true });
  const child = spawn(process.execPath, [cli, 'wait', '--repo', 'example/repo', '--pr', '1'], { env: h.env });
  t.after(() => { if (child.exitCode === null) child.kill('SIGKILL'); });
  let stdout = ''; child.stdout.on('data', chunk => stdout += chunk);
  const exited = new Promise(resolve => child.on('exit', (code, signal) => resolve({ code, signal })));
  let pid;
  for (let i = 0; i < 100; i++) {
    try { pid = Number(await readFile(join(h.dir, 'pid'), 'utf8')); break; } catch { await new Promise(resolve => setTimeout(resolve, 10)); }
  }
  assert.ok(pid); child.kill('SIGTERM');
  assert.equal((await exited).code, 143); assert.equal(JSON.parse(stdout).kind, 'INTERRUPTED');
  assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' });
});
test('help and invalid scope work without executing gh', async t => {
  const h = await harness(t, { error: true });
  const r = await exec(process.execPath, [cli, '--help'], { env: h.env });
  assert.match(r.stdout, /Read-only PR facts/);
  await assert.rejects(exec(process.execPath, [cli, 'wait', '--repo', 'example/repo', '--pr', '0'], { env: h.env }), error => error.code === 64);
  await assert.rejects(readFile(join(h.dir, 'calls.jsonl')), { code: 'ENOENT' });
});
test('review endpoint is ready while a human review still blocks merging', async t => {
  const h = await harness(t, { facts: { reviewDecision: 'REVIEW_REQUIRED', mergeStateStatus: 'BLOCKED' } });
  assert.equal((await h.run()).code, 2);
  const r = await h.run('wait', ['--until', 'review']);
  assert.equal(r.code, 0); assert.equal(r.value.kind, 'READY');
});
test('a branch behind its base needs attention whatever GitHub merge state says', async t => {
  for (const until of ['merge', 'review']) {
    const h = await harness(t, { behindBy: 3, facts: { reviewDecision: 'REVIEW_REQUIRED', mergeStateStatus: 'BLOCKED' } });
    const r = await h.run('wait', ['--until', until]);
    assert.equal(r.code, 2); assert.ok(r.value.rows[0].reasons.includes('behind-base'));
    assert.equal(r.value.rows[0].behindBy, 3);
  }
});
test('a required check that has not reported yet prevents readiness', async t => {
  const h = await harness(t, { required: ['build', 'Svc-Worker'] }), r = await h.run('wait', ['--timeout', '1', '--until', 'review']);
  assert.equal(r.code, 4); assert.deepEqual(r.value.rows[0].reasons, ['required-checks-not-reported']);
  assert.deepEqual(r.value.rows[0].missingRequired, ['Svc-Worker']);
});
test('an Azure Pipelines run waiting on an environment approval reports the gate', async t => {
  const build = 'https://dev.azure.com/org/proj/_build/results?buildId=42';
  const h = await harness(t, {
    checks: [
      { __typename: 'CheckRun', name: 'Svc', status: 'QUEUED', conclusion: null, detailsUrl: build },
      { __typename: 'CheckRun', name: 'Svc (Build)', status: 'IN_PROGRESS', conclusion: null, detailsUrl: `${build}&jobId=j` },
    ],
    timelines: { 42: [
      { id: 'stage', type: 'Stage', name: 'Deploy Microservice - dev (northeurope)', identifier: 'deploy_service_dev_northeurope' },
      { id: 'cp', type: 'Checkpoint', parentId: 'stage', state: 'inProgress' },
      { id: 'approval-1', type: 'Checkpoint.Approval', parentId: 'cp', state: 'inProgress', startTime: 't0' },
      { id: 'approval-0', type: 'Checkpoint.Approval', parentId: 'cp', state: 'completed' },
    ] },
  });
  const r = await h.run('wait', ['--until', 'review']);
  assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['deployment-approval-pending']);
  assert.deepEqual(r.value.rows[0].approvals, [{ check: 'Svc', buildId: 42, organization: 'https://dev.azure.com/org', project: 'proj',
    approvalId: 'approval-1', stage: 'Deploy Microservice - dev (northeurope)', stageId: 'deploy_service_dev_northeurope', waitingSince: 't0' }]);
  const timelineCalls = (await readFile(join(h.dir, 'calls.jsonl'), 'utf8')).split('\n').filter(line => line.includes('/timeline'));
  assert.equal(timelineCalls.length, 1, 'Only the pending run-level check is looked up.');
});

const minutesAgo = m => new Date(Date.now() - m * 60000).toISOString();
const runningBuild = { __typename: 'CheckRun', name: 'Svc', status: 'IN_PROGRESS', conclusion: null, detailsUrl: 'https://dev.azure.com/org/proj/_build/results?buildId=42' };
const sonar = 'TEST & SCAN: Run Tests with SonarCloud Analysis';
test('a step running far longer than in the last successful build is reported as slow', async t => {
  const h = await harness(t, {
    checks: [runningBuild], definitions: { 42: 7 }, latestSucceeded: { 7: 41 },
    timelines: {
      42: [{ id: 's', type: 'Task', name: sonar, state: 'inProgress', startTime: minutesAgo(22) }],
      41: [{ id: 's', type: 'Task', name: sonar, state: 'completed', startTime: minutesAgo(102), finishTime: minutesAgo(100) }],
    },
  });
  const r = await h.run('wait');
  assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['slow-step']);
  assert.deepEqual(r.value.rows[0].slowSteps, [{ check: 'Svc', buildId: 42, step: sonar, runningMinutes: 22, usualMinutes: 2 }]);
});
test('a long step that usually takes as long keeps waiting', async t => {
  const h = await harness(t, {
    checks: [runningBuild], definitions: { 42: 7 }, latestSucceeded: { 7: 41 },
    timelines: {
      42: [{ id: 'f', type: 'Task', name: 'TESTS: Functional', state: 'inProgress', startTime: minutesAgo(20) }],
      41: [{ id: 'f', type: 'Task', name: 'TESTS: Functional', state: 'completed', startTime: minutesAgo(140), finishTime: minutesAgo(117) }],
    },
  });
  const r = await h.run('wait', ['--timeout', '1']);
  assert.equal(r.code, 4); assert.deepEqual(r.value.rows[0].reasons, ['pending-checks']);
  assert.deepEqual(r.value.rows[0].slowSteps, []);
});
test('without a comparable successful step, a step is slow only after 30 minutes', async t => {
  const timelines = minutes => ({ 42: [{ id: 'n', type: 'Task', name: 'New step', state: 'inProgress', startTime: minutesAgo(minutes) }] });
  const fresh = await harness(t, { checks: [runningBuild], definitions: { 42: 7 }, timelines: timelines(25) });
  assert.equal((await fresh.run('wait', ['--timeout', '1'])).code, 4);
  const stuck = await harness(t, { checks: [runningBuild], definitions: { 42: 7 }, timelines: timelines(31) });
  const r = await stuck.run('wait');
  assert.equal(r.code, 2); assert.equal(r.value.rows[0].slowSteps[0].usualMinutes, null);
});
test('acknowledged thread waits through pending checks and still blocks ready once checks pass', async t => {
  const h = await harness(t, { transition: true, threads: [unresolved] });
  const r = await h.run('wait', ['--ack', 'thread-101']);
  assert.equal(r.code, 2); assert.equal(r.value.kind, 'ATTENTION');
  assert.deepEqual(r.value.rows[0].reasons, ['unresolved-threads']);
  assert.deepEqual(r.value.rows[0].acknowledged, ['unresolved-threads']);
  assert.equal(r.value.rows[0].checks[0].state, 'SUCCESS');
});
test('unacknowledged thread still triggers attention alongside an acknowledged thread', async t => {
  const secondThread = { ...unresolved, id: 'thread-202' };
  const h = await harness(t, { pending: true, threads: [unresolved, secondThread] });
  const r = await h.run('wait', ['--ack', 'thread-101']);
  assert.equal(r.code, 2); assert.deepEqual(r.value.rows[0].reasons, ['unresolved-threads']);
});
test('unacknowledged approval gate triggers attention alongside an acknowledged thread until both are acknowledged', async t => {
  const build = 'https://dev.azure.com/org/proj/_build/results?buildId=42';
  const h = await harness(t, {
    threads: [unresolved],
    checks: [{ __typename: 'CheckRun', name: 'Svc', status: 'QUEUED', conclusion: null, detailsUrl: build }],
    timelines: { 42: [
      { id: 'stage', type: 'Stage', name: 'Deploy - dev', identifier: 'deploy_dev' },
      { id: 'cp', type: 'Checkpoint', parentId: 'stage', state: 'inProgress' },
      { id: 'approval-1', type: 'Checkpoint.Approval', parentId: 'cp', state: 'inProgress', startTime: 't0' },
    ] },
  });
  const rGate = await h.run('wait', ['--ack', 'thread-101', '--until', 'review']);
  assert.equal(rGate.code, 2); assert.deepEqual(rGate.value.rows[0].reasons, ['deployment-approval-pending', 'unresolved-threads']);
  assert.deepEqual(rGate.value.rows[0].acknowledged, ['unresolved-threads']);
  const rAckedBoth = await h.run('wait', ['--ack', 'thread-101', '--ack', 'approval-1', '--until', 'review', '--timeout', '1']);
  assert.equal(rAckedBoth.code, 4); assert.deepEqual(rAckedBoth.value.rows[0].reasons, ['pending-checks']);
});
test('acknowledged slow step keeps waiting while in progress', async t => {
  const h = await harness(t, {
    checks: [runningBuild], definitions: { 42: 7 }, latestSucceeded: { 7: 41 },
    timelines: {
      42: [{ id: 's', type: 'Task', name: sonar, state: 'inProgress', startTime: minutesAgo(22) }],
      41: [{ id: 's', type: 'Task', name: sonar, state: 'completed', startTime: minutesAgo(102), finishTime: minutesAgo(100) }],
    },
  });
  const r = await h.run('wait', ['--ack', `42:${sonar}`, '--timeout', '1']);
  assert.equal(r.code, 4); assert.deepEqual(r.value.rows[0].reasons, ['pending-checks']);
});
test('pending bot review request waits instead of returning ready, while human requests do not', async t => {
  const bot = await harness(t, {
    facts: {
      reviewDecision: 'REVIEW_REQUIRED', mergeStateStatus: 'BLOCKED',
      reviewRequests: { nodes: [{ requestedReviewer: { __typename: 'Bot', login: 'copilot-pull-request-reviewer' } }] },
    },
  });
  const rBot = await bot.run('wait', ['--until', 'review', '--timeout', '1']);
  assert.equal(rBot.code, 4);
  assert.equal(rBot.value.rows[0].kind, 'WAITING');
  assert.deepEqual(rBot.value.rows[0].reasons, ['pending-bot-review']);
  assert.deepEqual(rBot.value.rows[0].pendingBotReviewers, ['copilot-pull-request-reviewer']);

  const human = await harness(t, {
    facts: {
      reviewDecision: 'REVIEW_REQUIRED', mergeStateStatus: 'BLOCKED',
      reviewRequests: { nodes: [{ requestedReviewer: { __typename: 'User', login: 'teammate' } }] },
    },
  });
  const rHuman = await human.run('wait', ['--until', 'review']);
  assert.equal(rHuman.code, 0);
  assert.equal(rHuman.value.kind, 'READY');
  assert.deepEqual(rHuman.value.rows[0].pendingBotReviewers, []);
});
test('blank ack key is rejected without querying GitHub', async t => {
  const h = await harness(t, { error: true });
  await assert.rejects(exec(process.execPath, [cli, 'wait', '--repo', 'example/repo', '--pr', '1', '--ack', '   '], { env: h.env }), error => error.code === 64);
  await assert.rejects(readFile(join(h.dir, 'calls.jsonl')), { code: 'ENOENT' });
});
