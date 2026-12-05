---
name: show-me
description: >-
  Use when a person needs to see how something works, what changed, why it failed, or how choices differ. Lead with a visual explanation or something they can try, in or outside code. Don't wait for an explicit request for a diagram or walkthrough.
  Not for rewriting prose, merely opening an existing artifact, testing an implementation, or running a product design experiment.
---

# Show the part the reader would otherwise have to imagine

Start with the practical result. For a relationship, show the parts together. For a change over time, show the transition. When trying an input would explain the difference better than describing it, let the reader try it. A simple fact can stay a sentence.

## Show it in chat when one view is enough

Choose the shape of the explanation to match the question:

- **What calls what?** A call tree shows the route without spreading it across sentences.
  ```text
  saveGoal
  ├─ validateSplit
  └─ persistGoal
     └─ refreshCalendar
  ```
- **What is the rule?** Show the actual branch, or pseudocode when language details would obscure it.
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
- **What lives where?** Sketch the component or file tree. A diff can show what moves in the tree itself:
  ```diff
   <GoalEditor>
  -  <MacroSliders />
  +  <MacroSplitField />
     <SaveGoalButton />
  ```
  For file ownership, label each branch with the responsibility it owns. For alternatives with the same criteria, use a compact table instead.
- **Who acts next?** A sequence diagram separates the caller from the part it waits for:
  ```mermaid
  sequenceDiagram
    Editor->>Store: Save goal
    Store-->>Editor: Saved goal
    Editor->>Calendar: Show the saved target
  ```

These are visual answers, not fallbacks for missing HTML. Use an interactive page when the reader gains something by changing an input, following a sequence, or inspecting layers. Don't turn a paragraph into labeled boxes. Keep enough context to make the example meaningful and distinguish a simulation from an observed result.

## Walk through a code change

Read the diff against its actual base and inspect the affected code. Assume the reader is new to this change. Lead with what someone can now do or what can go wrong; follow that path into the few lines that explain it. Put a concern or decision beside the behavior and lines it affects. Use plain words. Don't narrate every file or collect unrelated questions in a form.

For a review walkthrough, make the story the first view and **Full diff** a secondary view in the same Lavish artifact. Include the whole requested change, not just cited excerpts: every in-scope file and hunk, including deletions, untracked work in a working-tree comparison, and binary or metadata-only changes. Identify the repository and revisions or captured working tree. If a historical patch is unavailable, name the gap instead of silently substituting today's code.

Use Lavish's bundled Git viewer rather than building a different one for each review. Its line comments keep the file, old or new side, and line number. Add your own anchored note where it helps the reader challenge a decision. Check the file list against Git and try a line annotation before handoff. A focused question about a line can still be answered with just that excerpt. A walkthrough isn't permission to edit code or post a forge review.

## Deliver the explanation

For an interactive page, use [Browser authoring](references/browser-authoring.md) for fidelity, readability and interaction checks. Use [Lavish](../lavish/SKILL.md) for private delivery and the live feedback loop. Send the artifact with one concrete thing to try; don't make the reader read the explanation twice.
