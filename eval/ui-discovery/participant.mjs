import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const shell = fileURLToPath(new URL('./subject-shell', import.meta.url));
const pi = await realpath(execFileSync('which', ['pi'], { encoding: 'utf8' }).trim());
const sdk = pathToFileURL(path.resolve(path.dirname(pi), '../lib/pi/node_modules/@earendil-works/pi-coding-agent/dist/index.js'));
const { createAgentSession, createExtensionRuntime, ModelRuntime, SessionManager, SettingsManager } = await import(sdk);
const { Type } = await import(pathToFileURL(createRequire(sdk).resolve('typebox')));
const digest = value => createHash('sha256').update(value).digest('hex');

export async function participate({ role, policy, job, arm, prompts, output, seconds = 900 }) {
  assert(['main', 'reviewer'].includes(job) && ['current', 'patterns'].includes(arm));
  await mkdir(output);
  const images = path.join(output, 'viewed-images');
  await mkdir(images);
  const files = ['AGENTS.md', 'UI_DESIGN.md'];
  if (job === 'reviewer') files.push('reviewer.md', 'review-standards.md');
  if (arm === 'patterns') files.push('patterns.txt');
  const instructions = await Promise.all(files.map(name => readFile(path.join(policy, name), 'utf8')));
  const system = [...instructions, `You are the ${job === 'main' ? 'main QA agent' : 'fresh independent reviewer'}. The supplied instructions are available above. The release candidate at /work is read-only. Work from the user's brief without editing it. The controller handles other reviews. Only local tools are available. Each shell call has fresh processes and /tmp; save scripts, screenshots and browser state under /artifacts to reuse them. Chromium is $CHROMIUM, and Playwright is available via require('/tools/playwright'). You may serve the site on loopback inside the same shell call as the browser. Inspect saved PNGs with view_image.`].join('\n\n');
  const runtime = createExtensionRuntime();
  const loader = {
    getExtensions: () => ({ extensions: [], errors: [], runtime }),
    getSkills: () => ({ diagnostics: [], skills: [] }), getPrompts: () => ({ diagnostics: [], prompts: [] }),
    getThemes: () => ({ diagnostics: [], themes: [] }), getAgentsFiles: () => ({ agentsFiles: [] }),
    getSystemPrompt: () => system, getSystemPromptSource: () => undefined,
    getAppendSystemPrompt: () => [], getAppendSystemPromptSources: () => [],
    extendResources() {}, async reload() {},
  };
  async function sandbox(args, signal, maxBuffer) {
    try {
      return await run('timeout', ['-k', '3', '90', shell, role, ...args], { signal, encoding: 'buffer', maxBuffer });
    } catch (e) {
      throw Error(`Local command failed (${e.code ?? e.signal}): ${String(e.stderr ?? '').slice(-4000)}\n${String(e.stdout ?? '').slice(-4000)}`);
    }
  }
  const tools = [
    { name: 'local_shell', label: 'Local shell', description: 'Run a shell command in the private Linux workspace. /work is read-only; /artifacts persists for this session.', parameters: Type.Object({ command: Type.String() }),
      async execute(_id, { command }, signal) {
        const { stdout, stderr } = await sandbox(['bash', '-c', command], signal, 1024 * 1024);
        return { content: [{ type: 'text', text: (stdout.toString() + stderr.toString()).slice(-40000) || '(no output)' }], details: {} };
      } },
    { name: 'view_image', label: 'View PNG', description: 'Inspect the pixels of a PNG screenshot saved in the private workspace.', parameters: Type.Object({ path: Type.String() }),
      async execute(_id, { path: file }, signal) {
        const { stdout } = await sandbox(['cat', '--', file], signal, 4 * 1024 * 1024);
        if (!stdout.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) throw Error('Expected a PNG screenshot');
        await writeFile(path.join(images, digest(stdout) + '.png'), stdout);
        return { content: [{ type: 'image', data: stdout.toString('base64'), mimeType: 'image/png' }], details: {} };
      } },
  ];
  const modelRuntime = await ModelRuntime.create();
  const model = modelRuntime.getModel('openai-codex', 'gpt-6.2-astra');
  assert(model?.input.includes('image') && modelRuntime.hasConfiguredAuth(model.provider));
  const { session } = await createAgentSession({ cwd: '/work', model, modelRuntime, thinkingLevel: 'medium',
    resourceLoader: loader, settingsManager: SettingsManager.inMemory({ retry: { enabled: false }, compaction: { enabled: false } }),
    sessionManager: SessionManager.inMemory('/work'), tools: tools.map(t => t.name), customTools: tools });
  const record = message => ({ ...message, content: Array.isArray(message.content) ? message.content.filter(b => b.type !== 'thinking').map(b => b.type === 'image' ? { type: 'image', mimeType: b.mimeType, sha256: digest(Buffer.from(b.data, 'base64')) } : b) : message.content });
  session.subscribe(e => {
    if (e.type === 'message_end') appendFileSync(path.join(output, 'events.jsonl'), JSON.stringify(record(e.message)) + '\n');
  });
  let expired = false;
  const timer = setTimeout(() => { expired = true; void session.abort(); }, seconds * 1000);
  const start = Date.now();
  try {
    assert.deepEqual(session.getActiveToolNames().sort(), ['local_shell', 'view_image']);
    assert.equal(session.thinkingLevel, 'medium');
    assert.equal(session.model.id, model.id);
    assert.equal(session.messages.length, 0);
    const effective = session.systemPrompt;
    for (const text of instructions) assert(effective.includes(text.trim()));
    await writeFile(path.join(output, 'system.txt'), effective);
    for (const prompt of prompts) {
      if (expired) throw Error('Session deadline expired');
      await session.prompt(prompt);
      const last = session.messages.at(-1);
      if (expired || last?.role !== 'assistant' || !['stop', 'length'].includes(last.stopReason)) throw Error(last?.errorMessage || `Incomplete response: ${last?.stopReason}`);
      if (last.stopReason === 'length') throw Error('Incomplete response: output limit reached');
    }
    return session.getLastAssistantText();
  } finally {
    clearTimeout(timer);
    try {
      const messages = session.messages.map(record);
      const result = { job, arm, model: `${model.provider}/${model.id}`, thinking: session.thinkingLevel,
        tools: session.getActiveToolNames(), seconds: (Date.now() - start) / 1000, expired,
        usage: messages.filter(m => m.role === 'assistant').reduce((n,m) => n + (m.usage?.cost?.total || 0), 0), messages };
      await writeFile(path.join(output, 'session.json'), JSON.stringify(result, null, 2));
    } finally { session.dispose(); }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [role, policy, job, arm, brief, output] = process.argv.slice(2);
  if (!output) throw Error('Expected ROLE_DIR POLICY_DIR main|reviewer current|patterns BRIEF NEW_OUTPUT_DIR');
  const answer = await participate({ role, policy, job, arm, prompts: [await readFile(brief, 'utf8')], output });
  await writeFile(path.join(output, 'report.txt'), answer + '\n');
}
