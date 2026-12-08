import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
async function hashes(directory, names) {
  return Object.fromEntries(await Promise.all(names.map(async name => [name, createHash('sha256').update(await readFile(path.join(directory, name))).digest('hex')])));
}
export async function fingerprint(policy) {
  const binary = name => realpath(execFileSync('which', [name], { encoding: 'utf8' }).trim());
  return {
    policy: await hashes(policy, ['AGENTS.md','UI_DESIGN.md','reviewer.md','review-standards.md','patterns.txt']),
    tools: await hashes(here, ['participant.mjs','subject-shell','subject.mjs','preflight.mjs','fingerprint.mjs','package-lock.json']),
    pi: await binary('pi'), chromium: process.env.CHROMIUM ? await realpath(process.env.CHROMIUM) : await binary('chromium'), node: process.execPath,
  };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await fingerprint(process.argv[2])));
