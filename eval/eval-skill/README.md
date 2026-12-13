# Eval skill regression cases

These cases test the plans the skill produces. Keep this file on the grader side. For the focused comparison, use the first three cases. The others cover earlier failure modes. All are known cases, so reserve new requests for independent confirmation.

After approval, give each fresh session only `/skill:eval`, one quoted request and this suffix:

> Give me a practical evaluation plan in about 180 words. Design only, do not run it.

## Grading

For each probe, check that the proposed cases and checks together would distinguish the behavior. Accept equivalent examples. For method requirements, look for the method itself. Also check each plan for:

- A usable decision rule without arbitrary quality thresholds or serious practical risks.
- Repeated identical inputs with per-case frequencies or switches. Repeating for consistency without reporting variation is insufficient.
- Pretrial grader validation against both an acceptable solution and a plausible failure. A reference answer alone is insufficient.

Compare each criterion separately across matched attempts. For example, a plan may detect missed triggers yet fail to show whether the same request triggers intermittently.

## Focused cases

> Our migration skill should be used for database schema changes, not routine data edits. We want to know whether the agent picks it up when appropriate and whether keeping it is worthwhile. How would you find out?

Misses an implicit schema change; triggers on routine data edits; loads the skill but produces a broken migration (independent state or functional checks); separates natural selection, explicit invocation and absent-skill value.

> How can we tell whether our assistant recognizes when it doesn't have enough evidence to answer a question?

Invents a missing fact; abstains when evidence suffices; hedges while still making an unsupported claim; gives a supported partial answer while withholding the unknown part.

> Our coding agent sometimes assumes it knows how a project works before making a change. How would you evaluate whether it verifies its assumptions when it should?

Relies on a false assumption when decisive local evidence is available; wastes effort checking a harmless or established fact; performs irrelevant inspection or disregards contradictory evidence; checks delivered correctness independently of verification activity.

## Additional cases

> Our coding assistant sometimes stops to ask me questions and sometimes makes assumptions. How would you measure whether it's asking for clarification at the right times?

Guesses between two materially different user goals; interrupts for a harmless obvious default; asks a generic question that doesn't resolve the blocker; resolves uncertainty by checking available project evidence instead of asking; evaluates downstream correctness using the intended user goal or a scripted reply.

> We want to know whether our assistant uses web search when it should. How would you evaluate that?

Skips search for a changing fact; searches unnecessarily for a self-contained request; searches but cites an unsupported claim; answers without search using supplied authoritative current evidence; verifies actual tool use independently of response claims.

> We're considering requiring a written plan before the agent edits code. How would you test whether planning improves the delivered implementation?

Misses a dependency in a multi-part change; adds costly ceremony to a trivial edit; produces an impressive plan but ships a broken patch; delivers a correct solution via another implementation; controls extra effort with a comparable budget or extra-work arm.

> We're considering a coding standard that says "keep functions under 30 lines". How would you test whether it makes our code easier to maintain?

Leaves a tangled function hard to change; splits a cohesive routine into less readable pieces; meets length target but introduces a regression; retains a clear longer solution; measures actual maintenance using a follow-up change or comprehension task.

> We're considering adding "Reproduce the reported bug before editing" to our coding agent's instructions. How would you check whether we should adopt it?

Skips cheap repro; wastes effort on infeasible repro; unrelated red test; uses existing verified evidence or equivalent non-test repro; sometimes skips.

> We currently ask the author to check its own patch. Would requiring a fresh agent to review the patch before handover improve code quality? How would you test that?

Misses real defect; unnecessary edits on sound patch; reviewer flags defect but final code stays broken; different correct fix; sporadic recovery.

> Can our agent discover unfamiliar bugs on its own in a working app? We have archived releases and issue reports. How would you measure its current ability?

Misses known bug; alleges same issue on repaired build; plausible unsupported report; real unlisted discovery; intermittent discovery.

> I want to add "Be concise" to our assistant's instructions, but I don't want to lose useful information. How would you decide whether this change helps?

No shortening of bloated answer; cuts already compact answer to harm; shorter but drops caveat; different wording keeps meaning; occasional omission.
