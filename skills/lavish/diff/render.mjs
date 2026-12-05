import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { preloadDiffHTML } from '@pierre/diffs/ssr';
import { capture } from './capture.mjs';

const usage = `Usage: node render.mjs --repo DIR [--base COMMIT] [--head COMMIT] [--story FRAGMENT.html] [--notes NOTES.json] [-- paths...]
Writes a self-contained HTML review to stdout. Without --head, compares the base (default HEAD) to the working tree including nonignored untracked paths. Pathspecs are relative to the repository root.`;
const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const resource = (name) => readFile(new URL(name, import.meta.url), 'utf8');
function notesForFiles(input, files) {
  if (!Array.isArray(input)) throw Error('Expected a JSON array of notes.');
  const grouped = new Map();
  for (const n of input) {
    if (
      !n ||
      !['old', 'new'].includes(n.side) ||
      typeof n.path !== 'string' ||
      !Number.isSafeInteger(n.line) ||
      n.line < 1 ||
      typeof n.text !== 'string' ||
      !n.text.trim()
    )
      throw Error('A note needs path, side (old/new), positive line, and text.');
    const index = files.findIndex((f) => (n.side === 'old' ? f.old : f.next) === n.path);
    if (index < 0) throw Error(`Note path is not on the ${n.side} side: ${n.path}`);
    const at = grouped.get(index) || new Map(),
      slot = `${n.side === 'old' ? 'deletions' : 'additions'}-${n.line}`;
    at.set(slot, [...(at.get(slot) || []), n.text]);
    grouped.set(index, at);
  }
  return grouped;
}
async function render() {
  const { values, positionals: paths } = parseArgs({
    options: {
      repo: { type: 'string' },
      base: { type: 'string', default: 'HEAD' },
      head: { type: 'string' },
      story: { type: 'string' },
      notes: { type: 'string' },
      help: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  if (values.help) return process.stdout.write(usage + '\n');
  if (!values.repo) throw Error(usage);
  const { patch, files, ...meta } = capture({ ...values, paths });
  const [shell, style, js, story, notes] = await Promise.all([
    resource('viewer.html'),
    resource('viewer.css'),
    resource('viewer.js'),
    values.story ? readFile(values.story, 'utf8') : '',
    values.notes ? readFile(values.notes, 'utf8').then(JSON.parse) : [],
  ]);
  const groups = notesForFiles(notes, files),
    templates = [];
  let theme = '',
    sprite = '';
  for (const [i, f] of files.entries()) {
    const slots = groups.get(i) || new Map();
    if (!f.diff.hunks.length && slots.size) throw Error(`No source lines for notes in ${f.path}`);
    if (!f.diff.hunks.length) continue;
    for (const layout of f.old && f.next ? ['unified', 'split'] : ['unified']) {
      const annotations = [...slots.keys()].map((key) => {
        const [side, line] = key.split('-');
        return { side, lineNumber: Number(line) };
      });
      const rendered = await preloadDiffHTML({
        fileDiff: f.diff,
        annotations,
        options: {
          theme: 'github-dark',
          themeType: 'dark',
          diffStyle: layout,
          overflow: 'wrap',
          disableFileHeader: true,
        },
      });
      if (!theme) {
        theme =
          '@scope (.diffroot) {\n' +
          [...rendered.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
            .map((m) => m[1])
            .join('\n')
            .replaceAll(':host', ':scope') +
          '\n}';
        sprite = rendered.slice(0, rendered.indexOf('<style'));
      }
      let body = rendered.slice(rendered.indexOf('<pre '));
      for (const [slot, texts] of slots) {
        const marker = `<slot name="annotation-${slot}"></slot>`;
        if (!body.includes(marker)) throw Error(`Note outside the captured diff: ${f.path} ${slot}`);
        body = body.replace(marker, () =>
          texts
            .map(
              (t) =>
                `<aside class="review-note" data-author-note="${slot.split('-')[1]}"><strong>Review note</strong> ${esc(t)}</aside>`,
            )
            .join(''),
        );
      }
      templates.push(`<template id="lv-patch-${i}-${layout}">${body}</template>`);
    }
  }
  const data = {
    ...meta,
    story: Boolean(values.story),
    raw: patch.toString('base64'),
    files: files.map(({ diff, ...f }) => f),
  };
  const parts = new Map([
    ['<!-- title -->', esc(meta.repo) + ' · Code review'],
    ['<!-- project -->', esc(meta.repo)],
    ['/* viewer css */', style + '\n' + theme],
    ['<!-- diff sprite -->', sprite],
    ['<!-- story -->', story],
    ['<!-- diff templates -->', templates.join('\n')],
    ['<!-- data -->', JSON.stringify(data).replaceAll('<', '\\u003c')],
    ['/* viewer js */', js],
  ]);
  const markers =
    /<!-- (?:title|project|diff sprite|story|diff templates|data) -->|\/\* viewer (?:css|js) \*\//g;
  process.stdout.write(shell.replace(markers, (k) => parts.get(k)));
}
render().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
