---
name: self-review
description: >-
  Explicit-only independent review of our own changes by a fresh reviewer that does not see this conversation.
  The reviewer applies a stricter bar than PR review: correctness, end-to-end behavior, product intent, simplicity, design, vagueness and detail preferences.
  Not for reviewing someone else's pull request (use pull-requests).
disable-model-invocation: true
---

# Review our own changes

A fresh reviewer checks our work against `reviewer.md` without this conversation. You prepare its brief, run it, and assess its report.

## Prepare the brief

Identify the scope from the conversation and the user's request: repositories, committed ranges, uncommitted changes and other relevant files. Ask the user only when an ambiguity would change the scope.

Write the brief to a new file from `mktemp -t self-review-brief.XXXXXX`. Include only facts the reviewer needs:

- for each Git comparison, the absolute repository path, exact base and head commit SHAs, and any path filters
- for uncommitted changes, the absolute repository path, "uncommitted changes", and any path filters
- for explicit-path reviews, the absolute file or directory paths, which need not belong to a repository
- the requirements, each with its source, such as a ticket, a user decision or a contract
- the intended behavior and who uses it

Leave out your own conclusions, known concerns, how you verified the work and anything else from this conversation that would steer the reviewer.

## Run the reviewer

Run this from the current working directory and allow it up to 1800 seconds:

```sh
pi --no-session -p \
  "Read <this skill's directory>/reviewer.md as your review guide and <brief file> as your brief. Review the changes described in the brief, following the review guide."
```

Add `--model <provider/model>` or `--thinking <level>` only when the user asked for a specific model or effort level. A review usually takes 5 to 20 minutes. If the command fails, report its output and stop.

## Assess the report

Treat each item as a claim. Check it against the current code and the requirements before acting on it.

- Fix items that are clearly right and within the agreed scope.
- Bring the user every item labelled **Decision**, every item you could not settle, and every item you reject, with the reason.
- Start each one with its concrete case, as the report does.

Do not repeat reviews to obtain a clean report. Run another review only when the user asks.
