---
name: show-me
description: >-
  Use when a person needs to see how existing code or a subsystem works, what changed, why it failed, or how choices differ, or when an HTML artifact or code-review walkthrough needs a private browser view, annotations, or a live feedback loop (Lavish).
  Lead with a visual explanation or interactive view without waiting to be asked.
  Not for rewriting prose, testing an implementation, or running a product design experiment.
---

# Show the part the reader would otherwise have to imagine

Start with the practical result. For a relationship, show the parts together. For a change over time, show the transition. When trying an input would explain the difference better than describing it, let the reader try it. A simple fact can stay a sentence.

## 1. Trace the real code before drawing

This is a read-only investigation unless the user asked for edits.

- **Assess scope:** For a narrow module or function, trace in a single pass. For a multi-file subsystem, decompose it into 2–4 distinct slices (for example API entry, core rules, messaging/worker, external boundaries) and trace each end-to-end before combining.
- **Read implementations and definitions — never guess from names:** Open the real definitions for constants, routes, permissions, error codes, validators, and handlers before citing them. If a path cannot be verified from code, say so explicitly rather than inferring it.
- **Cover five things during exploration:**
  1. **Entry point** — what triggers the flow.
  2. **Call chain & transforms** — follow the actual calls and how data changes at each step.
  3. **Key abstractions** — read the central types and services so you know what each actually owns.
  4. **Boundaries** — where this subsystem crosses into other services, queues, storage, or third-party APIs.
  5. **Non-obvious behavior** — pitfalls, ordering constraints, edge cases, or historical quirks a newcomer would miss.

## 2. Show it concisely in chat when one view is enough

Say each point once — do not repeat the same flow across multiple prose headings. Prefer compact structured blocks (`condition → outcome`, pseudocode, call trees, tables, or diagrams) over prose bullets whenever showing branching logic, flows, or state transitions. Pick the visual shape that matches the question:

- **What calls what?** A call tree shows the route without spreading it across sentences.
  ```text
  saveGoal
  ├─ validateSplit
  └─ persistGoal
     └─ refreshCalendar
  ```
- **What is the rule?** Show the actual branch, or compact pseudocode when language details would obscure it.
  ```text
  no reading     → connecting
  failed reading → disconnected
  valid reading  → look at the counts
  ```
- **What changed?** Put a small before/after diff beside the effect. Show the whole block if a small hunk would hide its owner or the order of operations.
  ```diff
  + save(result)
    publish(result)
  ```
- **What lives where?** Sketch the component or file tree labeled with responsibilities. For alternatives with the same criteria, use a compact table instead.
- **Who acts next?** A Mermaid sequence diagram separates the caller from the part it waits for:
  ```mermaid
  sequenceDiagram
    Editor->>Store: Save goal
    Store-->>Editor: Saved goal
    Editor->>Calendar: Show the saved target
  ```

These are visual answers, not fallbacks for missing HTML. Use an interactive page when the reader gains something by changing an input, following a sequence, or inspecting layers. Don't turn a paragraph into labeled boxes. Keep enough context to make the example meaningful and distinguish a simulation from an observed result.

## 3. Walk through a code change (Git diffs)

Read the diff against its actual base and inspect the affected code. Lead with what someone can now do or what can go wrong, then follow that path into the lines that explain it. Put a concern or decision beside the behavior and lines it affects.

For any Git diff or code-review walkthrough, always use the [bundled diff viewer](diff/README.md) (`node <this skill's directory>/diff/render.mjs --repo <repo> ...`) rather than hand-authoring diff HTML or calling `lavish-axi playbook code`. Pass `--story <fragment.html>` for a walkthrough-first view (with Walkthrough, Split, and Full diff modes) and `--notes <notes.json>` for anchored line notes. Include the whole requested change (every in-scope file and hunk, including deletions, untracked files in working-tree comparisons, and binary/metadata changes). Check the file list against Git and verify a line annotation before handoff. A walkthrough is not permission to edit code or post a forge review.

## 4. Open and review interactive HTML in Lavish

Use `lavish-axi` (or `npx -y lavish-axi` if not installed) for private browser delivery, annotations, and live feedback. Consult the CLI for current syntax and design guidance, and read [Browser authoring](references/browser-authoring.md) for fidelity and interaction checks on custom explanations:
- `lavish-axi --help` and `lavish-axi poll --help` for commands and feedback loop
- `lavish-axi design` for design direction and current snippets
- `lavish-axi playbook <id>` for focused layout guidance (`lavish-axi playbook` lists available playbooks)

When explaining or reviewing a structural change across any supported stack (DI wiring, public API / OpenAPI, database schema, routes, Terraform/IaC modules, CI workflows — check `projections extractor list`), if `projections` is installed you can generate a self-contained interactive view with `projections show` or `projections compare <base>..<head> --html <file>` (use `--trust` only for code you trust and are authorized to run) and embed it beside a Lavish page via `<iframe src="./<file>.html">` with an explicit height. Do not open a Projections `.html` directly in Lavish (its `connect-src 'none'` CSP blocks Lavish's SDK). Prefer interactive `--html` over `--png` on large multi-hundred-node graphs.

Open the artifact with `lavish-axi <html-file>` (add `--no-open` for a remote reviewer and send the private URL; never use `lavish-axi share`). Verify it serves the intended artifact, then run `lavish-axi poll <html-file>` in the foreground in this agent. An open page or delivered link is not a listener.

After handling feedback, run `lavish-axi poll <html-file> --agent-reply "<what changed>"` to reply and wait for the next annotation (use `--agent-reply-file -` for multiline Markdown). Use standalone `reply` only when the user explicitly asks for a final handoff without further polling. If a wait is interrupted after a reply was posted, resume with plain `poll`.

If opening or polling reports an ended session (`session_ended: true`), handle any final feedback, report back in chat, and stop. If the browser disconnected, ask whether to reopen or end the session; do not reopen uninvited.
