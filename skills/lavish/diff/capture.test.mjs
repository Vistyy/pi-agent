import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { capture } from './capture.mjs';

function repository(t) {
  const dir = mkdtempSync(join(tmpdir(), 'lavish-diff-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const repo = join(dir, 'example');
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
  const put = (name, data) => writeFileSync(join(repo, name), data);
  git('init', '-q');
  put('.gitignore', 'private.tmp\n');
  put('before name.txt', 'keep me\n');
  put('run.sh', 'echo hello\n');
  put('remove.txt', 'obsolete\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  return { dir, repo, git, put };
}

test('a frozen comparison keeps both renamed paths, deleted sides, file modes and binary bytes', (t) => {
  const { repo, git, put } = repository(t);
  renameSync(join(repo, 'before name.txt'), join(repo, 'after "name".txt'));
  rmSync(join(repo, 'remove.txt'));
  chmodSync(join(repo, 'run.sh'), 0o755);
  put('image.ico', Buffer.from([0, 0, 1, 0, 7]));
  git('add', '.');
  git('commit', '-qm', 'change');
  const review = capture({ repo, base: 'HEAD~', head: 'HEAD', paths: [] });
  assert.deepEqual(
    review.files.map((f) => [f.old, f.next]),
    [
      ['before name.txt', 'after "name".txt'],
      [null, 'image.ico'],
      ['remove.txt', null],
      ['run.sh', 'run.sh'],
    ],
  );
  const mode = review.files.find((f) => f.path === 'run.sh');
  assert.deepEqual([mode.oldMode, mode.newMode], ['100644', '100755']);
  const image = review.files.find((f) => f.binary);
  assert.deepEqual(Buffer.from(image.preview.url.split(',')[1], 'base64'), git('show', 'HEAD:image.ico'));
  assert.deepEqual(
    review.patch,
    git('diff', '--full-index', '--binary', '--find-renames', 'HEAD~', 'HEAD', '--'),
  );
});

test('working-tree review includes scoped untracked files without touching the index or loading ignored files', (t) => {
  const { repo, git, put } = repository(t);
  put('run.sh', 'echo changed\n');
  put('new <file>.txt', 'new\n');
  put('empty', '');
  put('private.tmp', 'ignored\n');
  const before = git('status', '--porcelain=v1', '-z');
  const scope = { repo, base: 'HEAD', paths: ['run.sh', 'new <file>.txt', 'empty'] };
  const once = capture(scope),
    twice = capture(scope);
  assert.equal(once.digest, twice.digest);
  assert.equal(once.head, 'working tree');
  assert.deepEqual(
    once.files.map((f) => [f.path, f.added, f.removed]),
    [
      ['run.sh', 1, 1],
      ['empty', 0, 0],
      ['new <file>.txt', 1, 0],
    ],
  );
  assert.deepEqual(before, git('status', '--porcelain=v1', '-z'));
  assert.equal(git('diff', '--cached').length, 0);
});

test('a note that cannot be anchored fails the build instead of publishing a misleading review', (t) => {
  const { dir, repo, put } = repository(t);
  put('run.sh', 'echo changed\n');
  const notes = join(dir, 'notes.json');
  writeFileSync(notes, JSON.stringify([{ path: 'run.sh', side: 'old', line: 88, text: 'Verify this.' }]));
  const cli = fileURLToPath(new URL('./render.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [cli, '--repo', repo, '--notes', notes], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Note outside the captured diff: run\.sh deletions-88/);
});
