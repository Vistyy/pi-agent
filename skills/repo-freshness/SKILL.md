---
name: repo-freshness
description: Use before investigating a Git checkout, when resuming work and before delivering code-based findings or changes. Check which revision the task targets and whether local work can be preserved.
---

# Check the source revision

For current source, run `python3 ~/.pi/agent/skills/repo-freshness/scripts/check-repo-freshness.py <repo> [<repo> ...]`. It needs Git and access to the remote. It fetches and compares against the remote's default branch without changing the checked-out files. Pass `--branch <name>` or `--remote <name>` when the task targets another branch or remote. If the task names a commit, range, deployment or set of local changes, inspect that target. Report upstream differences separately. A failed fetch need not block inspection of a named local revision.

Read each repository's result. Local commits or a dirty tree do not by themselves mean the checkout lacks upstream changes. A failed fetch means freshness is unverified.

Only fast-forward a checkout that is known to be idle, clean, on the intended branch and strictly behind. Before a fast-forward, check `git status --porcelain --untracked-files=normal` so local settings cannot hide untracked work. A clean tree does not establish that nobody is working there. Otherwise leave the checkout alone and inspect the fetched revision in a separate worktree, or verify that the affected files and their dependencies are unchanged. Preserve local commits and other branches. If the task requires reconciling conflicting branches, stop and ask. Never reset or rebase someone else's work. If upstream advances before delivery, reassess the result against the new revision.
