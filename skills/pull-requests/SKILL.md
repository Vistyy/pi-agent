---
name: pull-requests
description: Use when asked to open a pull request, review its diff, check its status, address feedback or failing checks, or watch it. Local changes and commits alone do not start this workflow.
---

# Work on a pull request

Use the requested repository, PR and branch. Distinguish these requests:

- **Review the PR:** Read [the review guide](review.md). Inspect the diff and report findings here. Do not fix code or post comments as part of the review.
- **Check the PR:** Run the [observer](references/watcher.md) in `status` mode once. Report the checks, review threads and blockers, then stop.
- **Address feedback or failing checks:** Follow [the follow-up guide](follow-up.md) for the named issues. Read the full discussions before acting. Do not start a watch unless requested.
- **Watch the PR:** Use the observer in `wait` mode and follow the [watch instructions](follow-up.md#4-watch-through-the-requested-endpoint). Watching does not authorize changes, merging, enabling auto-merge or deployment.
- **Open a PR:** Confirm the repository, base, head and exact diff. Use the repository template and [PR description guide](references/pr-description.md). Run the bundled body checker before publication. Show what will be published and wait for confirmation before pushing or opening the PR. Pass the body as a file or structured data. Open it ready for review unless the user requested a draft. Read back the URL, base, head, draft status and body. Stop there unless the user also requested follow-up.
