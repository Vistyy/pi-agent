## Open the requested diff

Use this launcher from an interactive Pi session with the Hunk bridge loaded and Herdr available. For a single repository, pass the repository path. It opens Hunk in a new, unfocused Herdr tab, connects the window to this conversation and prints the review's file and hunk structure:

```sh
<this skill's directory>/open-review.sh <repository> <base> <head>
```

Pass only the repository for uncommitted changes. Hunk `diff` arguments such as `-- <path>` go after the revisions.

For a change that spans repositories, open one combined review instead. Give each repository as `<repository>:<base>..<head>`, or as `<repository>` alone for its uncommitted changes:

```sh
<this skill's directory>/open-review.sh --repos <repository>:<base>..<head> <repository> ...
```

File paths in a combined review start with the repository's folder name, such as `Order/src/...`. The script prints the review's session ID first. Use that ID in place of `--repo <repository>` in every `hunk session` command.

## Annotate the diff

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

Tell the user which tab contains the diff. To reply to an anchored note, use the same heredoc with `{"replyTo": "<note id>", "author": "Pi", "summary": "<reply>"}`. If the review has closed, answer in Pi and identify the file and line. For an open review, also give the substantive answer in the ongoing conversation unless the user asked for thread-only replies. Identify the change being discussed so the reader need not find the original note.
