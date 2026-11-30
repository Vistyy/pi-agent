---
name: lavish
description: Turn complex or visual agent responses into rich, reviewable HTML artifacts (HTML files) the user can annotate and send feedback on, using the lavish-axi CLI. Use when about to give a plan, comparison, diagram, table, code diff, report, or anything easier to grasp visually than as prose.
---

# Lavish Editor

Lavish Editor opens agent-generated HTML in the browser so a human can annotate it and send feedback back to the agent.
Reach for it when a plan, comparison, diagram, table, code view, report, prototype, or review loop will be clearer as a page than as prose.

## Current guidance lives in the CLI

Use the configured `lavish-axi` launcher when installed. Otherwise substitute `npx -y lavish-axi` for `lavish-axi` throughout the review. Consult the CLI for syntax and design. Use the review rules below to decide when to wait, stop, or reopen a board.

- `lavish-axi --help` for commands and supported workflows
- `lavish-axi poll --help` for receiving feedback and replying during review
- `lavish-axi design` for design direction and current snippets
- `lavish-axi playbook <id>` for focused guidance (`lavish-axi playbook` lists the available playbooks)

## Stay with the review

Open the artifact with `lavish-axi <html-file>`. For a remote reviewer, add `--no-open` and send the returned URL in a progress message. Once the board opens, run `lavish-axi poll <html-file>` in the foreground in this agent. An open page or a delivered link is not a listener.

After handling feedback on an open board, run `lavish-axi poll <html-file> --agent-reply "<what changed>"` to reply and wait for the next annotation. Use standalone `reply` only when the user explicitly asks for a final handoff without further polling. Finishing the artifact is not that request. If the wait is interrupted after the reply was posted, resume with plain `poll` so the reply is not duplicated.

If opening or polling reports an ended session (including feedback with `session_ended: true`), handle any final feedback, report back in chat, and stop. If the browser disconnected, ask whether to reopen or end the session. Do not run the open command again for either case without the user's direction.

## Request

$ARGUMENTS

If the request above is non-empty, the user invoked `/lavish` explicitly - fetch the current CLI guidance, then build that artifact as an HTML file.
If it is empty, infer what to visualize from the conversation.
