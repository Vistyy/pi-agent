---
name: self-review
description: >-
  Use after the author's checks, before handing over code, behavior-changing configuration or a final evidence-backed write-up that someone will act on or share externally. Also use when the user asks for independent review of our work. Not for routine answers or drafts still being discussed.
  Run a fresh Pi reviewer without the author conversation. Assess correctness, end-to-end behavior, the evidence for claims, product intent, simplicity, design, vagueness and detail preferences.
  Not for assessing a selected pull request, regardless of who wrote it. For that assessment the user invokes /skill:pr-review.
---

# Review our own changes

A fresh reviewer checks our work against `reviewer.md` without this conversation. You prepare its brief, run it, and assess its report.

## Prepare the brief

Identify the scope from the conversation and the user's request: repositories, committed ranges, uncommitted changes and other relevant files. Ask the user only when an ambiguity would change the scope.

Write the brief to a new file from `mktemp -t self-review-brief.XXXXXX`. Include only facts the reviewer needs:

- for each Git comparison, the absolute repository path, exact base and head commit SHAs, and any path filters
- for uncommitted changes, the absolute repository path, "uncommitted changes", the exact comparison base SHA and any path filters
- for explicit-path reviews, the absolute file or directory paths, which need not belong to a repository
- for a final write-up, the path to the exact draft and the primary evidence it cites. Save the draft locally if it exists only in chat.
- the requirements, each with its source, such as a ticket, a user decision or a contract
- the intended behavior or decision and who will use the result

Give the reviewer the work itself, including claims and evidence in a write-up under review. Leave out your separate conclusions, verification notes and conversation so the reviewer can assess it independently.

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

After any later edit, rerun affected checks. A review finding does not automatically warrant a new test or harness. Apply the [test selection rule](../../AGENTS.md#checks). If the edit changes behavior, a contract or a design decision, have a fresh agent review the revised change. Do not repeat reviews for routine cleanup or to obtain a clean report.
