---
name: walkthrough
description: >-
  Use when asked to walk through a pull request, commits, or uncommitted changes so the reader understands what changed and why. Explain the actual change visually with the relevant code alongside it. Open Hunk when the user asks to inspect the diff there. Use pull-requests for a PR assessment.
---

# Walk through a change

Read the selected diff and enough surrounding code to explain it, regardless of who wrote it. If the user names no revision, use the changes from this conversation. Include every affected repository. Keep documented reasons separate from your interpretation.

Start with one concrete case: what happened before, what happens now, and why the difference matters. Show the mechanism on the actual change. For example, when a request crosses two services, draw both connections, mark which one changed, and put the changed configuration line beside that connection. A reader should be able to connect the behavior to its source without opening another tool.

Use [show-me](../show-me/SKILL.md) to choose the view. A short diagram and snippet in chat can explain one change. When the reader needs to trace several steps or compare versions side by side, build the visual around the real diff. Keep the explanation, the relevant code and the discussion together. For a Lavish review, follow the skill's live feedback instructions.

Organize the rest by what changes for the reader, not by file order. Point out consequential trade-offs, uncertainties and decisions worth revisiting. Account briefly for smaller changes. Answer follow-ups where the reader is discussing the change, with enough of the original context that they don't have to scroll back. Change code only if asked.

If the user requests a Hunk walkthrough or asks to open the diff there, follow [the Hunk instructions](hunk.md). Do not open Hunk by default. When the walkthrough ends, summarize decisions and remaining questions and continue the agreed work.
