---
name: self-improve
description: Use when the user flags a mistake for prevention, says a previous fix did not hold, or the same mistake has happened twice. Also use when asked to look back over a conversation for lessons or to find recurring mistakes in a repository. An ordinary correction does not start an audit.
---

# Prevent mistakes from recurring

**A correction during another task:** Fix the current work. If the user flagged the mistake for prevention or it has recurred, mark what happened and what should have happened in one sentence in the conversation. If the user says it was fixed before, treat that as their report until you check the earlier fix. Continue the task. Return to the mark at the end unless the user asks to handle prevention now.

**A requested conversation retrospective:** Start the review now, even if the user has not identified a mistake. Inspect the active conversation for missed checks, unsupported assumptions and work the user had to ask for twice. Cite the action or message behind each finding. If using a saved transcript, verify the session identity and workspace and follow the active branch. Do not count discarded attempts as actions on that branch. If you cannot verify the branch, use the visible exchange and say what you could not check. Do not search unrelated chats.

**A requested repository audit:** Look for incidents in the named repository's commits, reverts and review discussions. State the history range you inspected and any sources you could not access. Call a mistake recurring only when you can identify two distinct occurrences, not two mentions of one incident. Do not require the user to supply examples. Use past conversations only when the user identifies them.

For prevention, find what allowed the mistake. If a safeguard exists, check whether it missed the case or never ran. Propose a change where it would prevent recurrence. Prefer a type or executable check over a reminder when it can enforce the decision. Say what would change, where, and how to verify it. If no lasting change is justified, say why and close the mark.

If the same project-specific coding mistake occurred in two distinct cases and the right choice depends on context, check for an existing standard. If no standard applies and a type or executable check cannot enforce the choice, use [coding-standards](../coding-standards/SKILL.md) to propose a scoped rule. Show both cases and ask for approval before writing the rule.

A correction authorizes fixing the current work, not changing future policy. An audit or retrospective authorizes investigation, not implementation. Get approval for each proposed lasting remedy, including changes to product code outside the current fix. After approval, show that a new check rejects the original mistake and accepts a valid case. Report when the original incident cannot be replayed.
