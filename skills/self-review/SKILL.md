---
name: self-review
description: >-
  Use after the author's checks, before handing over non-trivial, stateful, risky, or externally shared code, behavior-changing configuration, or evidence-backed write-ups. Also use when the user asks for independent review of our work. Skip for routine answers, small straightforward edits, or drafts still being discussed.
  Run a fresh reviewer via the Pi CLI in bash (not a subagent tool), without the author conversation. Assess real bugs, design and product choices, and codebase-rot patterns (test bloat, narrating comments, unneeded wrappers/guards) while skipping speculative low-ROI edge cases.
  Not for assessing a selected pull request.
---

# Review our own changes

A fresh reviewer checks our work against `reviewer.md` without this conversation. You prepare its brief, run it, and assess its report.

## Prepare the brief

Identify the scope from the conversation and the user's request: repositories, committed ranges, uncommitted changes, or files. Ask the user only when ambiguity would change scope.

Write the brief to a new file from `mktemp -t self-review-brief.XXXXXX`. Include only facts the reviewer needs:
- For Git comparisons: absolute repo path, exact base and head SHAs, and any path filters.
- For uncommitted changes: absolute repo path, `"uncommitted changes"`, exact comparison base SHA, and path filters.
- For explicit paths or final write-ups: absolute file paths and the primary evidence cited (save chat-only drafts locally first).
- Requirements with their source (ticket, contract, or user decision) and the intended behavior.

Give the reviewer the work itself; omit your own conclusions, verification notes, and conversation so the review stays independent.

## Run the reviewer

Set the reviewer by writing one `provider/model` value to the agent directory's `reviewer-models` file.

Run from the current working directory:

```sh
reviewer=$(cat "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/reviewer-models") || exit 1
pi --no-session --model "${reviewer:?No reviewer configured in reviewer-models}" --thinking medium -p \
  "Read <this skill's directory>/reviewer.md as your review guide and <brief file> as your brief. Review the changes described in the brief, following the review guide."
```

Override `--model` or `--thinking` only if the user asked. If the reviewer fails or returns no usable output, report why review is outstanding and do not call the change ready.

## Assess the report

Treat every finding as a claim and verify it against current code and requirements before acting:
- Fix findings that are clearly right and within agreed scope (including deleting agent-slop tests, noise comments, or dead wrappers).
- Bring scope/product decisions, material disagreements, and unresolved risks to the user with the concrete case.
- Rerun affected checks after edits. A review finding does not automatically justify adding a new test; add one only when the regression it prevents is worth maintaining.
- Run a follow-up delta review **only** when follow-up edits change architecture, stateful/concurrency behavior, external contracts, or non-trivial logic. Skip delta re-review for straightforward localized fixes, test cleanup, comment removal, or formatting, and never loop reviews just to chase a clean report.
