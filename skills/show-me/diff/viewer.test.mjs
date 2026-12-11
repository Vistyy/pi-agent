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

test('folder tree compacts single-child dirs, Split keeps walkthrough and diff visible, and Viewed collapses files', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'lavish-diff-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(dir, 'sample');
  mkdirSync(join(repo, 'src', 'deep', 'nested'), { recursive: true });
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
  writeFileSync(join(repo, 'src', 'deep', 'nested', 'app.js'), 'const a = 1;\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  writeFileSync(join(repo, 'src', 'deep', 'nested', 'app.js'), 'const a = 2;\n');
  const story = join(dir, 'story.html'),
    output = join(dir, 'index.html');
  writeFileSync(
    story,
    `<p>Walkthrough</p><button id="go" data-diff-path="src/deep/nested/app.js" data-diff-line="1">Jump</button>
<table><tr><td><code>VeryLongIdentifierNameThatWouldOverflowANarrowColumnWithoutScrolling</code></td><td><code>AnotherVeryLongIdentifierNameToTriggerMinContentExpansion</code></td></tr></table>
<script>addEventListener('DOMContentLoaded', () => {
  document.getElementById('lv-splitTab').click();
  const splitOpen = !document.getElementById('lv-story').hidden && !document.getElementById('lv-full').hidden;
  document.getElementById('go').click();
  const stayedSplit = document.getElementById('lv-workspace').classList.contains('is-split');
  const storyRect = document.getElementById('lv-story').getBoundingClientRect();
  const fullRect = document.getElementById('lv-full').getBoundingClientRect();
  const noOverlap = storyRect.right <= fullRect.left;
  const fileListCollapsedInSplit = !document.getElementById('lv-fileList').open;
  const dirLabel = document.querySelector('#lv-paths details.lv-dir > summary')?.textContent;
  const chk = document.querySelector('#lv-file-0 .lv-viewed input');
  chk.click();
  const viewedText = document.getElementById('lv-viewedCount').textContent;
  const collapsed = !document.getElementById('lv-file-0').open;
  document.getElementById('lv-diffTab').click();
  document.getElementById('lv-fileList').open = false;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
  const sidebarStayedClosedOnJ = !document.getElementById('lv-fileList').open;
  const filter = document.getElementById('lv-filterFiles');
  filter.value = 'no-match-xyz';
  filter.dispatchEvent(new Event('input', { bubbles: true }));
  filter.blur();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'v', bubbles: true }));
  const viewedUnchangedWhenHidden = document.getElementById('lv-viewedCount').textContent === '1/1 viewed';
  document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
  const slashFocusedOnZeroMatches = document.activeElement === filter;
  document.documentElement.dataset.observed = btoa(JSON.stringify({
    splitOpen, stayedSplit, noOverlap, fileListCollapsedInSplit, dirLabel, viewedText, collapsed,
    sidebarStayedClosedOnJ, viewedUnchangedWhenHidden, slashFocusedOnZeroMatches,
  }));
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
      '--window-size=1440,900',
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
    splitOpen: true,
    stayedSplit: true,
    noOverlap: true,
    fileListCollapsedInSplit: true,
    dirLabel: 'src/deep/nested',
    viewedText: '1/1 viewed',
    collapsed: true,
    sidebarStayedClosedOnJ: true,
    viewedUnchangedWhenHidden: true,
    slashFocusedOnZeroMatches: true,
  });
});
