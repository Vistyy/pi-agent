import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parsePatchFiles } from '@pierre/diffs';

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
function git(cwd, args, { input, accepted = [0] } = {}) {
  const run = spawnSync('git', args, { cwd, input, maxBuffer: 128 * 1024 * 1024 });
  if (run.error) throw run.error;
  if (!accepted.includes(run.status))
    throw Error(run.stderr.toString().trim() || `git ${args[0]} failed (${run.status})`);
  return run.stdout;
}
function records(bytes) {
  return utf8.decode(bytes).split('\0').filter(Boolean);
}
function numstat(root, patch, reverse) {
  const flags = reverse ? ['--reverse'] : [];
  const rows = records(
    git(root, ['apply', ...flags, '--allow-empty', '--numstat', '-z', '-'], { input: patch }),
  ).map((row) => {
    const [, a, d, path] = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(row);
    return { path, binary: a === '-', added: Number(a) || 0, removed: Number(d) || 0 };
  });
  return reverse ? rows.reverse() : rows;
}
const diffFlags = [
  '--no-color',
  '--no-ext-diff',
  '--no-textconv',
  '--full-index',
  '--binary',
  '--src-prefix=a/',
  '--dst-prefix=b/',
];
function imagePreview(root, path, oid, working) {
  const type = { ico: 'x-icon', png: 'png', gif: 'gif', jpg: 'jpeg', jpeg: 'jpeg', webp: 'webp' }[
    path.split('.').pop().toLowerCase()
  ];
  if (!type || !oid || /^0+$/.test(oid)) return undefined;
  let bytes;
  if (working) {
    const p = join(root, path),
      st = lstatSync(p);
    if (!st.isFile() || st.size > 256 * 1024) return undefined;
    bytes = readFileSync(p);
    if (git(root, ['hash-object', '--stdin'], { input: bytes }).toString().trim() !== oid)
      throw Error(`File changed during capture: ${path}`);
  } else {
    if (Number(git(root, ['cat-file', '-s', oid]).toString()) > 256 * 1024) return undefined;
    bytes = git(root, ['cat-file', 'blob', oid]);
  }
  return { size: bytes.length, url: `data:image/${type};base64,${bytes.toString('base64')}` };
}
export function capture({ repo, base, head, paths }) {
  const root = utf8.decode(git(repo, ['rev-parse', '--show-toplevel'])).trimEnd();
  const revision = (ref) =>
    git(root, ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`])
      .toString()
      .trim();
  const from = revision(base),
    to = head ? revision(head) : null;
  const chunks = [
    git(root, ['diff', ...diffFlags, '--find-renames', from, ...(to ? [to] : []), '--', ...paths]),
  ];
  if (!to) {
    for (const name of records(
      git(root, ['ls-files', '-z', '--others', '--exclude-standard', '--', ...paths]),
    )) {
      const st = lstatSync(join(root, name));
      if (!st.isFile() && !st.isSymbolicLink()) throw Error(`Cannot capture untracked path: ${name}`);
      chunks.push(
        git(root, ['diff', '--no-index', ...diffFlags, '--', '/dev/null', name], { accepted: [0, 1] }),
      );
    }
  }
  const patch = Buffer.concat(chunks),
    digest = createHash('sha256').update(patch).digest('hex');
  const after = numstat(root, patch, false),
    before = numstat(root, patch, true);
  const parsed = patch.length
    ? parsePatchFiles(utf8.decode(patch), undefined, true).flatMap((p) => p.files)
    : [];
  if (parsed.length !== after.length || before.length !== after.length)
    throw Error('Cannot account for every file in the Git diff.');
  const files = after.map((record, i) => {
    const previous = before[i],
      diff = parsed[i];
    if (
      record.binary !== previous.binary ||
      record.added !== previous.removed ||
      record.removed !== previous.added ||
      diff.hunks.reduce((n, h) => n + h.additionLines, 0) !== record.added ||
      diff.hunks.reduce((n, h) => n + h.deletionLines, 0) !== record.removed
    ) {
      throw Error(`Cannot match rendered changes to Git: ${record.path}`);
    }
    diff.name = record.path;
    if (previous.path !== record.path) diff.prevName = previous.path;
    const old = diff.type === 'new' ? null : previous.path,
      next = diff.type === 'deleted' ? null : record.path;
    const preview = record.binary && next ? imagePreview(root, next, diff.newObjectId, !to) : undefined;
    return {
      ...record,
      old,
      next,
      oldMode: old && (diff.prevMode || diff.mode),
      newMode: next && diff.mode,
      preview,
      diff,
    };
  });
  return { repo: basename(root), base: from, head: to || 'working tree', digest, patch, files };
}
