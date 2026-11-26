---
name: principle-sequence-verifiable-units
description: >-
  Use while implementing any change that takes more than one edit, during sweeps, migrations, or runs of similar edits, and when ordering commits and PRs.
  Break work into small units that each end in a verifiable state, check each before the next, and order delivery so the sequence proves itself to a reviewer.
---

# Sequence work into verifiable units

Order work as a sequence of small units, each ending in a state you can check, and don't advance until the current unit's intended outcome is verified.

**Why:** A break caught at the unit that caused it is cheap to localize. A break caught after a batch is buried, and you have already built further on a broken base. Sequencing those same units into a delivery a reviewer can replay turns "trust me" into "watch it go red, then green."

**Execution.** In a sweep, migration, or any run of similar edits, verify each change before starting the next. Each unit is a before/after bracket: verified starting baseline, one coherent change, run the check, then proceed. Rebase only when the agreed workflow requires it.

For behavior-preserving refactors, establish a check of the affected observable contract before editing. Reuse existing tests that cover it; otherwise add a characterization or before/after check. Run the same checks after each structural change.

**Delivery.** Stack commits and PRs in the order that proves the work. For a bug fix, use the regression-check rule in AGENTS.md. Show the failing and passing results together when available. Other story orders are a subtraction before the reshape, a baseline capture before the treatment, the scaffold before the feature. Verify each stage against its intended outcome: a deliberately red reproducer must fail for the intended bug, not a setup error; the fix must make the same check pass. Intermediate commits need not be independently merge-ready; the test and fix can land together. The sequence reads as an argument.

Follow the [verification rules](../../AGENTS.md#verification) for each check.
