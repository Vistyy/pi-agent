---
name: self-improve
description: >-
  Investigate and prevent an agent mistake when the user invokes /skill:self-improve, flags a failure for prevention, reports a failed earlier fix, or requests a retrospective. Also use when the same mistake recurs. One incident is enough. An ordinary correction alone is not a request for an audit.
---

# Prevent the next occurrence

**Invoking this skill or asking for prevention means investigate now**, including when the command appears alongside a correction. Don't turn it into a reminder for the end of the task. Correct the immediate work when needed, but a corrected artifact or a promise to remember is not a prevention result.

For an ordinary correction, fix the task. If the mistake has recurred, mark what happened and what should have happened, then return to prevention at the end unless the user asks for it now.

## Follow the evidence

Start with the reported case, what the user intended, the action the agent took, and the actual result. For a retrospective, do not wait for the user to provide examples. Read decisions and feedback where the work happened: a saved artifact review may hold the conversation that chat only summarizes. Verify session identity, workspace and active branch when using saved transcripts. If evidence is missing, say what can and cannot be established. Don't search unrelated private history.

For a repository audit, inspect the named repository's commits, reverts and review discussions. State the range and gaps. Two mentions of one event do not make a recurrence; require two distinct occurrences only to call it recurring.

## Test what allowed it

Check the earlier fix before assuming it held. Was the safeguard missing, contradictory, not loaded, loaded but not followed, or run against the wrong thing? Choose an observation that distinguishes the plausible causes. Do not claim a root cause that the evidence cannot distinguish.

Prefer using or repairing an existing check (including running it earlier or unconditionally), removing conflicting guidance, or replacing a misleading instruction before adding a rule. Put a new safeguard where it can change the outcome. If the same project-specific coding mistake happened in two distinct cases, check existing standards; propose a scoped judgment rule in `CODING_STANDARDS.md` only if a type or executable check cannot enforce the choice.

Run an existing safeguard if that settles the case. Carry an authorized repair through verification. A correction or retrospective alone doesn't authorize changing future policy. For each proposed lasting remedy, show the replacement, who it affects and how to prove it, and obtain approval unless it was already given. After approval, show that the check rejects the original mistake and accepts a valid case, or state why replay is impossible; state what a synthetic replay does not prove (for example, live hook firing). Loading new wording proves delivery, not better model behavior. Additional agent trials require separate agreement.

End with what now prevents the mistake, the exact remedy awaiting a decision, or the remaining uncertainty and the next check. If the evidence warrants no lasting change, say why.
