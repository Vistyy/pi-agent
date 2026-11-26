---
name: self-review
description: >-
  Use before reporting our code or behavior-changing configuration ready, or when the user asks for an independent review of our changes. Run a fresh reviewer without the author conversation.
  The reviewer applies a stricter bar than PR review: correctness, end-to-end behavior, product intent, simplicity, design, vagueness and detail preferences.
  Not for assessing a selected pull request, regardless of who wrote it. For that assessment the user invokes /skill:pr-review.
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

Add `--model <provider/model>` or `--thinking <level>` only when the user asked for a specific model or effort level. A review usually takes 5 to 20 minutes. If the reviewer fails or returns no usable assessment, report why review is outstanding. Continue behavior checks, but do not call the change ready.

## Assess the report

Treat each item as a claim. Check it against the current code and the requirements before acting on it.

- Fix items that are clearly right and within the agreed scope.
- Bring the user decisions about scope or intended behavior, material disagreements and unresolved risks. Explain each with the concrete case. Handle routine cleanup yourself.

After any later edit, rerun affected checks. If the edit changes behavior, a contract or a design decision, have a fresh agent review the revised change. Do not repeat reviews for routine cleanup or to obtain a clean report.
