#!/usr/bin/env python3
"""Reject agent-local paths and verification noise in PR bodies. Read stdin or one UTF-8 body file."""
import re
import sys
from pathlib import Path

LOCAL_PATH = re.compile(
    r"(?:file://\S+|/(?:Users|home|tmp|private/tmp|var/folders)/[^\s`<>]+"
    r"|\b[A-Za-z]:[\\/](?:Users|Temp)[\\/][^\s`<>]+"
    r"|(?<![\w/])(?:\.?\.?/)*(?:docs/tmp|\.worktrees|\.pi/agent|\.copilot)/[^\s`<>]+"
    r")",
    re.IGNORECASE,
)

NOISE = [
    (re.compile(r"\b\d[\d,]*\s+(?:[\w-]+\s+){0,5}(?:tests?|cases|scenarios)\b[^.\n]*\b(?:pass(?:ed|es)?|fail(?:ed|s)?)\b"
                r"|\b(?:tests?|suites?)\b:?[^.\n]{0,40}\bpassed:?\s+\d|\b(?:tests?|suites?):\s*\d[\d,]*\s+passed", re.IGNORECASE),
     'test counts: CI shows them. Link the build and state the behavior it proves.'),
    (re.compile(r"\b(?:CSharpier|dotnet format|git diff --check|Prettier|ESLint)\b[^.\n]*\bpass", re.IGNORECASE),
     'formatter or lint result: CI shows it. Remove it.'),
    (re.compile(r"\bfail(?:ed|s)? (?:before|against|on) the (?:original|implementation|old)|\bfailed before\b|\bred before\b",
                re.IGNORECASE),
     'test-development history: describe the behavior the tests protect, not how they were written.'),
    (re.compile(r"\b(?:results?|checks?|builds?|analysis|verification)\b[^.\n]{0,40}\b(?:is|are|remain|remains)\s+pending\b",
                re.IGNORECASE),
     'pending result: update the body when the result arrives instead.'),
    (re.compile(r"\bRun the\b[^.\n]{0,40}\b(?:pipelines?|unit tests?|component tests?|test projects?)\b", re.IGNORECASE),
     'rerunning CI is not a QA note: describe a scenario in a deployed environment and its expected result.'),
]


def main():
    if len(sys.argv) > 2:
        print('Usage: check-pr-body.py [body.md]', file=sys.stderr)
        return 2
    body = Path(sys.argv[1]).read_text(encoding='utf-8') if len(sys.argv) == 2 else sys.stdin.read()
    failures = []
    for number, line in enumerate(body.splitlines(), 1):
        failures += [(number, f'agent-local path is not reviewer-accessible: {match.group()}')
                     for match in LOCAL_PATH.finditer(line)]
        failures += [(number, f'{reason} Found: {match.group()}')
                     for pattern, reason in NOISE for match in pattern.finditer(line)]
    for number, message in failures:
        print(f'Line {number}: {message}', file=sys.stderr)
    if failures:
        return 1
    print('PR body check passed. Review audience relevance separately.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
