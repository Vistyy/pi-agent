import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

test('story excerpts and links use the requested source side, even when two Git entries share a path', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lavish-diff-browser-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(dir, 'sample');
  mkdirSync(repo);
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Review test',
        '-c',
        'user.email=test@invalid.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: repo },
    );
  git('init', '-q');
  writeFileSync(join(repo, 'sample.txt'), 'first line\nsecond line\n');
  writeFileSync(join(repo, 'run.sh'), 'old command\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  writeFileSync(join(repo, 'sample.txt'), 'new header\nfirst line\nsecond line\n');
  rmSync(join(repo, 'run.sh'));
  symlinkSync('program.sh', join(repo, 'run.sh'));
  const story = join(dir, 'story.html'),
    output = join(dir, 'index.html');
  writeFileSync(
    story,
    `<div id="old-excerpt" data-diff-excerpt="sample.txt" data-side="old" data-first="1" data-last="2"></div>
<div id="new-excerpt" data-diff-excerpt="run.sh" data-first="1" data-last="1"></div>
<button id="old" data-diff-path="run.sh" data-diff-side="old" data-diff-line="1">Open original</button>
<button id="missing" data-diff-path="missing" data-diff-line="1">Open missing</button>
<button id="next" data-diff-path="run.sh" data-diff-line="1">Open the link target</button>
<script>addEventListener('DOMContentLoaded', () => {
  const numbers = [...document.querySelectorAll('#old-excerpt [data-line-number-content]')].map(e=>e.textContent);
  const target = document.querySelector('#new-excerpt [data-content]')?.textContent.trim();
  const click = id => document.getElementById(id).click();
  function fileNote() {
    document.activeElement.closest('details').querySelector('.lv-fileinfo button').click();
    const label = document.getElementById('lv-noteAt').textContent;
    click('lv-cancel'); return label;
  }
  click('old'); const initial = document.querySelector('#lv-files .highlight')?.textContent.trim(), oldNote = fileNote();
  click('lv-storyTab'); click('missing');
  const stale = document.querySelector('#lv-files .highlight')?.textContent.trim() || '';
  const miss = document.getElementById('lv-receipt').textContent;
  click('lv-storyTab'); click('next'); const focus = document.activeElement.getAttribute('aria-label');
  const recovered = document.getElementById('lv-receipt').textContent, newNote = fileNote();
  const entries = [...document.querySelectorAll('#lv-paths button')].map(e=>e.textContent).filter(s=>s.startsWith('run.sh'));
  document.documentElement.dataset.observed = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({numbers,target,focus,oldNote,newNote,initial,stale,miss,recovered,entries}))));
});</script>`,
  );
  writeFileSync(
    output,
    execFileSync(process.execPath, [
      fileURLToPath(new URL('./render.mjs', import.meta.url)),
      '--repo',
      repo,
      '--story',
      story,
    ]),
  );
  const dom = execFileSync(
    process.env.CHROMIUM || 'chromium',
    [
      '--headless',
      '--disable-background-networking',
      '--disable-dev-shm-usage',
      `--user-data-dir=${join(dir, 'profile')}`,
      '--dump-dom',
      pathToFileURL(output).href,
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000, maxBuffer: 8 * 1024 * 1024 },
  );
  const observed = JSON.parse(Buffer.from(/data-observed="([^"]+)"/.exec(dom)[1], 'base64').toString());
  assert.deepEqual(observed, {
    numbers: ['1', '2'],
    target: 'program.sh',
    focus: 'Comment on run.sh, new line 1',
    initial: 'old command',
    oldNote: 'run.sh · old file',
    newNote: 'run.sh · new file',
    stale: '',
    miss: 'No new path missing in this comparison.',
    recovered: '',
    entries: ['run.sh · old file', 'run.sh · new file'],
  });
});
