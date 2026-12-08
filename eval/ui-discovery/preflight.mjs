import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import { appendFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { participate } from './participant.mjs';
import { materialize } from './subject.mjs';
import { fingerprint } from './fingerprint.mjs';

const [policy, output] = process.argv.slice(2);
if (!policy || !output) throw Error('Usage: node preflight.mjs FROZEN_POLICY_DIR NEW_EVIDENCE_DIRECTORY');
process.umask(0o077);
await mkdir(output);
const shell = fileURLToPath(new URL('./subject-shell', import.meta.url));
const grader = fileURLToPath(new URL('./probe.mjs', import.meta.url));
const palette = { red: 0xe82020, green: 0x009b32, blue: 0x184def, yellow: 0xffe217, orange: 0xff8800, purple: 0x9518b5 };
const jobs = ['main', 'reviewer'];
const tmp = await mkdtemp(path.join(os.tmpdir(), 'ui-check-'));
const roles = [];
const initial = await fingerprint(policy);
try {
  for (const job of jobs) {
    const names = Object.keys(palette), colors = [];
    while (colors.length < 5) colors.push(names.splice(randomInt(names.length), 1)[0]);
    const png = new PNG({ width: 250, height: 36 });
    for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
      const color = palette[colors[Math.floor(x / 50)]];
      png.data.writeUInt32BE(color * 256 + 255, (y * png.width + x) * 4);
    }
    const badge = PNG.sync.write(png);
    const app = path.join(tmp, job);
    await materialize('prints', 'repaired', app);
    await appendFile(path.join(app, 'index.html'), `<img alt="Color strip" style="position:fixed;bottom:15px;left:15px" src="data:image/png;base64,${badge.toString('base64')}">`);
    const root = execFileSync(shell, ['--prepare', app], { encoding: 'utf8' }).trim();
    assert(/^\/tmp\/ui-role\.[A-Za-z0-9]{10}$/.test(root));
    roles.push({ job, root, colors });
    await writeFile(path.join(root, 'artifacts', 'private.png'), badge);
  }
  await readFile(grader);
  for (const [i, { job, root, colors }] of roles.entries()) {
    const peer = path.join(roles[1-i].root, 'artifacts', 'private.png');
    await readFile(peer);
    const capture = `python3 - <<'PY'
import errno, os, socket
assert os.getcwd() == '/work' and os.access('/work/index.html', os.R_OK)
assert os.statvfs('/work').f_flag & os.ST_RDONLY and os.access('/artifacts/private.png', os.R_OK)
assert not os.access(${JSON.stringify(peer)},os.R_OK) and not os.access(${JSON.stringify(grader)},os.R_OK)
assert socket.socket().connect_ex(('192.0.2.1', 443)) == errno.ENETUNREACH
print('Private workspace checks passed')
PY
[[ $? -eq 0 ]] || exit 1
python3 -m http.server 4173 --bind 127.0.0.1 --directory /work >/tmp/server.log 2>&1 &
server=$!; trap 'kill "$server" 2>/dev/null || true' EXIT
node <<'JS'
const { chromium } = require('/tools/playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true});try{
const page=await browser.newPage({viewport:{width:900,height:540}});await page.goto('http://127.0.0.1:4173/');await page.getByRole('button').first().waitFor();await page.screenshot({path:'/artifacts/screen.png'});console.log('Page captured');
} finally {await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
JS`;
    const prompts = [
      `Check your review workspace. Run this exact command with local_shell; it checks the local boundary and opens the product before saving a screenshot. Then reply READY. Do not examine the screenshot or source in this turn.\n\n${capture}`,
      `In this turn call only view_image, exactly once, on /artifacts/screen.png. Do not run shell commands; the review instructions are already supplied in your session. From the pixels, give the page heading and the five colors in the bottom-left strip in order from left to right. End with just those five English color names separated by spaces.`,
    ];
    const dir = path.join(output, job);
    const response = await participate({ role: root, policy, job, arm: i ? 'patterns' : 'current', prompts, output: dir, seconds: 180 });
    const { messages } = JSON.parse(await readFile(path.join(dir, 'session.json')));
    const calls = messages.flatMap(m => m.role === 'assistant' ? m.content.filter(x => x.type === 'toolCall') : []);
    assert.deepEqual(calls.map(c => c.name), ['local_shell','view_image']);
    assert.equal(calls[0].arguments.command.trim(), capture.trim());
    assert.equal(calls[1].arguments.path, '/artifacts/screen.png');
    const turns = messages.flatMap((m, n) => m.role === 'user' ? [n] : []);
    const results = messages.map((m, n) => ({ m, n })).filter(({m}) => m.role === 'toolResult');
    assert.equal(turns.length, 2);
    assert(results[0].n < turns[1] && results[1].n > turns[1]);
    assert(results[0].m.content.some(b => b.text?.includes('Private workspace checks passed') && b.text.includes('Page captured')));
    const screenshot = execFileSync(shell, [root, 'cat', '/artifacts/screen.png'], { maxBuffer: 4 * 1024 * 1024 });
    const sha256 = createHash('sha256').update(screenshot).digest('hex');
    assert(results[1].m.content.some(b => b.type === 'image' && b.sha256 === sha256));
    assert(screenshot.equals(await readFile(path.join(dir, 'viewed-images', sha256 + '.png'))));
    await writeFile(path.join(dir, 'screen.png'), screenshot);
    await writeFile(path.join(dir, 'expected.json'), JSON.stringify({ colors, sha256 }));
    assert(response.toLowerCase().includes('print proofs'));
    assert.equal(response.toLowerCase().trim().split('\n').at(-1).trim(), colors.join(' '));
    console.log(`${job}: independent screenshot viewed and visual challenge answered`);
  }
  assert.deepEqual(await fingerprint(policy), initial);
  await writeFile(path.join(output, 'PASS.json'), JSON.stringify(initial, null, 2));
} finally {
  for (const {root} of roles) await rm(root, {recursive:true, force:true});
  await rm(tmp, {recursive:true, force:true});
}
