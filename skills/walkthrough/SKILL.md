---
name: walkthrough
description: >-
  Walk the user through selected changes in Hunk, regardless of author, with explanations and open questions anchored to the diff and replies in review threads.
  Use when asked for a Hunk walkthrough of a pull request, commits, or uncommitted changes. Use pull-requests for a PR assessment rather than a guided explanation.
---

# Walk through changes in Hunk

Explain the selected changes, whether you or someone else authored them. Lead with what the user should care about, not with a list of files.

Use the pull request, commits, or uncommitted changes the user names. Otherwise, show changes made in this conversation. Include every affected repository.

Distinguish reasons documented in tickets, discussions, or commits from your interpretation of the code.

## Open the review

Open one Hunk window per repository with this skill's script. It opens Hunk in a new, unfocused Herdr tab, connects the window to this conversation and prints the review's file and hunk structure:

```sh
<this skill's directory>/open-review.sh <repository> <base> <head>
```

Pass only the repository for uncommitted changes. Hunk `diff` arguments such as `-- <path>` go after the revisions.

For a change that spans repositories, open one combined review instead. Give each repository as `<repository>:<base>..<head>`, or as `<repository>` alone for its uncommitted changes:

```sh
<this skill's directory>/open-review.sh --repos <repository>:<base>..<head> <repository> ...
```

File paths in a combined review start with the repository's folder name, such as `Order/src/...`. The script prints the review's session ID first. Use that ID in place of `--repo <repository>` in every `hunk session` command.

## Write the walkthrough

Add all notes in one batch, in reading order. Pass the JSON through a quoted heredoc so the shell leaves backticks and quotes alone:

```sh
hunk session comment apply --repo <repository> --stdin --focus <<'JSON'
{"comments": [{"filePath": "<path>", "newLine": <line>, "author": "Pi", "summary": "1/4 ...", "rationale": "..."}]}
JSON
```

Use `oldLine` instead of `newLine` for removed lines. Guide the notes this way:

- Number the notes, such as `1/4`, so the user can follow them in order.
- Cover each important change: what it does, why it was done this way, and relevant alternatives.
- Raise decisions the user may want to revisit, assumptions, and open questions. Ask unsettled questions in the note.
- Point out anything that deserves a close look, such as risky logic, a trade-off or something you are unsure about.
- Add one final note listing the remaining changes briefly, so nothing is left out because it seemed minor.

Write each note as one short summary line plus a rationale of a few plain sentences. Start with a concrete case where it helps.

In the chat, tell the user the review is open, how many notes there are and which tab to look at. Do not repeat the notes there.

## Answer notes

The user's notes arrive in this conversation as Hunk review messages. Reply to each one in its thread with the same heredoc form, using `{"replyTo": "<note id>", "author": "Pi", "summary": "<reply>"}` items. Keep replies as short as a chat reply.

When a note asks for a change, say in the thread what you will change. Make code changes only when the user asks for them, and say in the thread when they are done.

When the user closes the review, summarize in the chat what was decided and what remains open, then continue with the agreed work.
