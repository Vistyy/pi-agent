# Review standards

Start from the user's goal, real callers, and contracts. Ask two questions:
1. Would I ship this as written?
2. Would I want the next engineer or coding agent to copy every pattern in this diff?

## What to catch

- **Real defects and breaking changes:** Reproducible bugs, broken invariants, swallowed transient errors, silent breaking API or contract changes, or existing tests weakened/rewritten to mask a regression.
- **Open product or contract decisions:** Unrequested fallbacks, ambiguous error shapes, or silent behavioral choices the requirements leave open. Separate these clearly from defects so the user can decide.
- **Design and ownership:** Duplicated domain logic outside its canonical owner, fragile symptom patches where a simpler design deletes complexity, or abstractions that add indirection without owning real policy.
- **Low-signal patterns that compound when copied:**
  - **Bloated or low-signal tests:** Disproportionate test volume for a small change (e.g., hundreds of lines of tests for a small branch), repetitive single-assertion or permutation boilerplate, mocked wiring assertions (`assert_called_once`) that hide real behavior, or expectations mirroring production formulas. Name what to delete or collapse.
  - **Copy-paste near-twins and reinvented helpers:** Re-typing a local helper or cloning near-identical blocks instead of reusing an existing repo helper, stdlib, or SDK feature, or adding a new dependency for something trivial.
  - **Silent fallbacks and suppressions:** `catch` blocks that log and return `null` / `[]` / `{}` / `false` (turning failures into fake empty/success states), or warning/type suppressions (`#pragma`, `@ts-expect-error`, `as any`, `SuppressMessage`) that paper over a real issue.
  - **Narrating implementation comments:** Comments that restate what the code already says. Keep comments only for a non-obvious *why* or external constraint.
  - **Unneeded abstractions and defensive clutter:** One-caller wrappers or adapters, unused compatibility flags or fallback modes, redundant type/null guards on values already validated at the caller boundary, and drive-by formatting/renaming outside the task's scope.

## What to skip

- **No finding quota:** Approving and saying **Ship as written** is a great outcome. If the diff is clean, sound, and worth copying, say so and stop. Never invent findings to appear thorough.
- **Reachability and ROI gate:** Before raising an edge case, trace a real caller or run the code to confirm it is reachable in production. Do not recommend handling a rare or theoretical edge case whose code and maintenance cost outweighs the real-world risk.
- **No taste-only churn:** Skip subjective naming tweaks, loop-vs-comprehension style, or formatting unless it causes real confusion or breaks repo standards.

## Verification discipline

- Leave the reviewed repository untouched. Run existing tests or cheap read-only probes on the exact candidate when safe (remembering detached worktrees exclude uncommitted edits).
- Check applicable project instructions, `CODING_STANDARDS.md`, and relevant tickets or PRs when they could change the conclusion. Mark already-known issues with their ticket/PR rather than presenting them as new.
- Report exact checks run and what remains unverified (do not treat passing mocks or compilation as end-to-end proof).
