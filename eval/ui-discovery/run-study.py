#!/usr/bin/env python3
"""Run one approved, browser-only comparison in a new private evidence directory."""
import argparse
import concurrent.futures
import hashlib
import json
import os
import random
import secrets
import shutil
import signal
import stat
import subprocess as sp
from pathlib import Path

HERE = Path(__file__).resolve().parent
JOBS = ('main', 'reviewer')
TASKS = ('prints', 'packing')
RELEASES = ('previous', 'repaired')
ARMS = ('current', 'patterns')


def save(file, value):
    file.write_text(json.dumps(value, indent=2) + '\n')


def hashes(directory):
    return {f.name: hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(directory.iterdir())}


def retain_artifacts(source, destination):
    destination.mkdir()
    for directory, _, files in os.walk(source, followlinks=False):
        target = destination / Path(directory).relative_to(source)
        target.mkdir(exist_ok=True)
        for name in files:
            file = Path(directory) / name
            if stat.S_ISREG(file.lstat().st_mode):
                shutil.copyfile(file, target/name)


def checked_fingerprint(policy, approved):
    current = json.loads(sp.check_output(['node', HERE/'fingerprint.mjs', policy], text=True))
    if current != approved:
        raise ValueError('The tools or instructions differ from the passed preflight')


def workflow(cell, evidence, approved):
    directory = evidence / 'results' / cell['id']
    directory.mkdir()
    subject = evidence / 'subjects' / (cell['task'] + '-' + cell['release'])
    brief = evidence / 'briefs' / (cell['task'] + '.txt')
    intended = hashes(subject)
    for job in JOBS:
        checked_fingerprint(evidence/'policy', approved)
        role = Path(sp.check_output([HERE/'subject-shell', '--prepare', subject], text=True).strip())
        assert role.parent == Path('/tmp') and role.name.startswith('ui-role.') and role.stat().st_uid == os.getuid()
        try:
            if hashes(role/'site') != intended:
                raise RuntimeError('Participant received a different release')
            args = ['node', HERE/'participant.mjs', role, evidence/'policy', job, cell['arm'], brief, directory/job]
            with (directory/(job + '.log')).open('wb') as log:
                process = sp.Popen(args, stdout=log, stderr=sp.STDOUT, start_new_session=True)
                try:
                    code = process.wait(925)
                except sp.TimeoutExpired:
                    os.killpg(process.pid, signal.SIGTERM)
                    try:
                        process.wait(5)
                    except sp.TimeoutExpired:
                        os.killpg(process.pid, signal.SIGKILL)
                        process.wait()
                    code = 124
            (directory/(job + '.status')).write_text(f'{code}\n')
            retain_artifacts(role/'artifacts', directory/(job + '-artifacts'))
            if hashes(role/'site') != intended:
                raise RuntimeError('Candidate changed during QA')
            print(cell['id'], job, code, flush=True)
        finally:
            shutil.rmtree(role)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('preflight', type=Path, help='preflight root with policy/ and live/PASS.json')
    parser.add_argument('output', type=Path, help='new grader-side evidence directory')
    args = parser.parse_args()
    out = args.output.resolve()
    approved = json.loads((args.preflight/'live/PASS.json').read_text())
    checked_fingerprint(args.preflight/'policy', approved)
    out.mkdir()
    save(out/'preflight.json', approved)
    shutil.copytree(args.preflight/'policy', out/'policy')
    (out/'briefs').mkdir()
    for task in TASKS:
        shutil.copyfile(HERE/'protocol/briefs'/(task+'.txt'), out/'briefs'/(task+'.txt'))
    shutil.copyfile(HERE/'protocol/README.md', out/'protocol.md')
    assert (out/'policy/patterns.txt').read_bytes() == (HERE/'protocol/patterns.txt').read_bytes()
    (out/'subjects').mkdir()
    (out/'results').mkdir()
    inputs = {}
    for task in TASKS:
        for release in RELEASES:
            key = task + '-' + release
            sp.run(['node', '--input-type=module', '-e', "import {materialize} from './subject.mjs'; await materialize(...process.argv.slice(1));", task, release, out/'subjects'/key], cwd=HERE, check=True)
            inputs[key] = hashes(out/'subjects'/key)
    save(out/'subject-hashes.json', inputs)
    seed = secrets.randbits(48)
    rng = random.Random(seed)
    blocks = [(t, r) for t in TASKS for r in RELEASES]
    rng.shuffle(blocks)
    orders = {block: rng.sample(ARMS, k=2) for block in blocks}
    cells = []
    for repetition in (1, 2):
        for block in (blocks if repetition == 1 else reversed(blocks)):
            for arm in (orders[block] if repetition == 1 else reversed(orders[block])):
                cells.append(dict(id=secrets.token_hex(5), task=block[0], release=block[1], arm=arm, repetition=repetition))
    save(out/'assignments.json', {'seed': seed, 'cells': cells})
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda cell: workflow(cell, out, approved), cells))


if __name__ == '__main__':
    os.umask(0o077)
    main()
