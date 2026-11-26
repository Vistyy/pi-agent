#!/usr/bin/env python3
"""Fetch and compare repositories without changing their branches or working files.

Usage: python3 check-repo-freshness.py REPO [REPO ...] [--remote origin] [--branch BRANCH]
The branch defaults to the remote's current default branch. Exit 1 means a checkout
is behind/diverged or freshness could not be established. Local commits and dirty
files are reported, not discarded or treated as stale remote refs.
"""

import argparse
import datetime as dt
import json
from pathlib import Path
import subprocess
import sys


def git(repo, *args):
    result = subprocess.run(
        ["git", "-C", str(repo), *args], capture_output=True, text=True, timeout=60
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or f"git {args[0]} failed")
    return result.stdout.strip()


def check(repo, remote, branch):
    root = Path(git(repo, "rev-parse", "--show-toplevel"))
    if branch is None:
        advertised = git(root, "ls-remote", "--symref", remote, "HEAD")
        branch = next(
            (line.split()[1].removeprefix("refs/heads/")
             for line in advertised.splitlines() if line.startswith("ref: refs/heads/")),
            None,
        )
        if branch is None:
            raise RuntimeError("The remote did not advertise a default branch; pass --branch")
    git(root, "check-ref-format", f"refs/heads/{branch}")
    base_ref = f"refs/remotes/{remote}/{branch}"
    git(root, "fetch", "--no-tags", "--no-recurse-submodules", remote,
        f"refs/heads/{branch}:{base_ref}")
    head = git(root, "rev-parse", "HEAD")
    base = git(root, "rev-parse", base_ref)
    ahead, behind = map(int, git(root, "rev-list", "--left-right", "--count", f"{head}...{base}").split())
    state = "diverged" if ahead and behind else "behind" if behind else "ahead" if ahead else "current"
    return {
        "repo": str(root), "status": state, "remote": remote, "baseRef": base_ref,
        "head": head, "base": base, "ahead": ahead, "behind": behind,
        "workingTreeChanged": bool(git(root, "status", "--porcelain")),
        "checkedAt": dt.datetime.now(dt.UTC).isoformat(),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repos", nargs="+", type=Path)
    parser.add_argument("--remote", default="origin")
    parser.add_argument("--branch", help="Remote branch to compare instead of its default branch")
    args = parser.parse_args()
    results = []
    for repo in args.repos:
        try:
            results.append(check(repo, args.remote, args.branch))
        except (RuntimeError, subprocess.TimeoutExpired, OSError) as error:
            results.append({"repo": str(repo), "status": "error", "error": str(error)})
    print(json.dumps(results, indent=2))
    return int(any(row["status"] in ("behind", "diverged", "error") for row in results))


if __name__ == "__main__":
    sys.exit(main())
