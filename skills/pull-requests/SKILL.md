---
name: pull-requests
description: Use when asked to open a pull request, check its status, address feedback or failing checks, inspect GitHub Actions for a PR, or watch it. Local changes and commits alone do not start this workflow.
---

# Work on a pull request

Use the requested repository, PR, and branch. Pick the mode that matches the request:

- **Check the PR:** Run the [observer](references/watcher.md) in `status` mode once. Report checks, review threads, and blockers, then stop.
- **Address feedback or failing checks:** Follow [follow-up](follow-up.md) for the named issues. Read full discussions before acting. Confirm before pushing; do not start a watch unless requested.
- **Check GitHub Actions:** Inspect the run and its tested revision as described in [follow-up](follow-up.md). Checking a run does not authorize rerunning it or dispatching a workflow.
- **Watch the PR (read-only):** Run the [observer](references/watcher.md) in `wait` mode. Plain watching does not authorize code changes, pushing, merging, auto-merge, or deployment.
- **Drive the PR ("babysit", "watch and fix"):** Follow [follow-up](follow-up.md): diagnose blockers, fix proven issues on the owning branch, run `self-review` on the delta, confirm the exact push, and keep watching until merge-ready, a human decision is needed, or the user stops. Driving never authorizes merging, auto-merge, or unapproved deployments.
- **Open a PR:** Confirm repo, base, head, and exact diff. Follow the repo template and [PR description](references/pr-description.md), run `scripts/check-pr-body.py`, write the body to a file, and present repo, base, head, commits, title, draft status (default ready for review), and body file link for confirmation before pushing or opening. Pass the body via file/structured payload, read back URL/base/head/draft status, and stop unless follow-up was requested.
