---
name: formal-verification
description: >-
  Create a project-local formal verification skill (model checker, SMT verifier, or property/mutation suite) or resync existing formal verification skills after code changes.
  Use via /skill:formal-verification to add a new formal check or to audit whether existing models and harnesses still match the code.
disable-model-invocation: true
---

# Formal verification skills (create and maintain)

Choose the mode from the user's request (or inspect `.agents/skills/` first when ambiguous):

- **Create:** find the highest-risk promise in the repo where tests rarely reach the failure case, verify one property, and leave a project-local skill in `.agents/skills/<name>/SKILL.md`.
- **Maintain:** bring existing project-local formal verification skills back in line after commits, merges, or refactors that touched covered code without rechecking it.

---

## Mode 1: Create a formal verification skill

Write the generated skill for an agent who reads it cold, mid-change, and has never seen your work. The user must be able to trust and act on the result without learning the verification language.

### Choose target and tool from the code

Answer from the codebase and ask the user only what you cannot observe. If the user named an area or bug, start there. Pick the strongest target where a broken promise harms users and tests rarely reach the failing case — not the easiest one to verify.

Pick the lowest-cost tool that answers the question:
- Bad event ordering, retries, redeliveries, webhooks, scheduled commands: model checker over a small model of the design (TLA+ by default, in any language).
- Code behavior across all inputs (memory safety, overflow, arithmetic/data-structure invariants): verifier that runs on the code; if none exists for this language, test the real code with generated inputs and mutations rather than a hand model of the function.
- Unbounded size properties: proof assistant or solver.

Prefer a tool the repo's developers can install and run, and state why you chose it.

### Quality bar

- **True to the code.** Every part of the model or harness points to code a reviewer can open. One indivisible step in the verification is one indivisible step in the code. Use names from the repo.
- **Able to fail.** Show each property failing on a broken variant of the code it guards (removed check, reordered step, or mutation).
- **Findings stay findings.** Report counterexamples in the code's words. Never weaken a property or model to make it pass, and do not edit product code unless the user asks.
- **Honest about scope.** State what is verified, under which bounds and assumptions, and what is left out.
- **Bounds with a reason.** Choose a bound only when you can explain why a defect would show up within it. Do not enumerate arbitrary ranges that add runtime without assurance.
- **Readable without the tool.** State the property and harm in one plain sentence each; tell counterexamples as short step sequences in the code's words.
- **Cheap to rerun.** One command, reproducible tool version, fast enough to run on every relevant change.
- **Kept in step with the code.** Record covered files/functions and the sync commit where you last confirmed alignment.

### Generate and prove the skill

Write `.agents/skills/<name>/SKILL.md` with YAML frontmatter naming the area and when to use it. From the skill alone, the next agent must be able to tell whether a change touches covered code, run the check, distinguish a real bug from a modeling error, and update the check when behavior intentionally changes. Include the coverage record and sync commit, instructing the next agent to move the sync commit forward only after confirming alignment at the new commit. Leave no placeholders.

For TLA+ models, instruct the next agent to run and read every result with the **statechart** skill by name. Do not copy `statechart`'s commands, options, or paths into the generated skill or its scripts.

Follow the generated skill once, as the next agent would, on a scratch change that breaks the property in the real code. Confirm it catches the break, then drop the scratch change and confirm the check returns to its baseline (passing, or failing only on reported findings).

### Hand off (Create)

Report what you verified, which tool you used and why, bounds and assumptions, findings in plain words, how to run it, and what it does not cover. Suggest a second target only if you found a close one. Point to `/skill:formal-verification` (Maintain mode) for future drift audits.

---

## Mode 2: Maintain existing formal verification skills

A stale formal check that keeps passing against code that no longer exists is worse than no check, because it looks like a proof.

### Outcomes and edit scope

Assign each check one outcome:
- **in sync:** no change since the sync commit alters what the check describes, and the check passes.
- **updated:** covered code changed, the verification now describes the new code, and the check passes.
- **bug:** the verification describes current code, and current code breaks the property (can combine with **updated**).
- **blocked:** could not be brought back in line or could not run; state why.

Edit only the verification (models, harnesses, property files, and the verify skill). Never edit product code unless the user asks. Never weaken a property or model to make a failing check pass.

### Pass

1. **Find the checks.** Find project-local skills in `.agents/skills/` that run a model checker, prover, or verifier against named code (or use the one the user named). Collect the property, covered code, bounds/assumptions, run command, and sync commit. If none exists, switch to Create mode. If no sync commit is recorded, use the last commit that touched the verification files and say so.
2. **Run as-is.** Run each check before changing anything and record the result. A pass only proves the old description holds; do not classify failures until step 5.
3. **Read every change to covered code.** Diff covered files from the sync commit to `HEAD` (including renamed, split, or moved functions and any new code writing the same guarded state) and read commit messages. Classify each change against the model/harness, not just the commit message:
   - **No effect:** formatting, comments, or uncovered paths.
   - **Verification no longer describes the code:** step atomicity, branches, checks, reachability, or value ranges changed.
   - **Promise changed on purpose:** intended behavior change backed by code comments, tests, changelog, or commit message (cite evidence).
   - **Promise may be broken:** behavior changed with no evidence the promise changed; treat subsequent failure as a bug candidate.
4. **Update from the code, not the result.** Update the model or harness from the code before rerunning so every piece again maps to real code and preserves indivisible steps. Change a property only for an intentional promise change, recording old wording, new wording, and evidence. Keep bounds unless the change invalidates them; note any reduction.
5. **Rerun and judge:**
   - **Pass:** prove the updated check can still fail by breaking the new code the way the property guards against (remove a check, reorder a step, or run mutations), confirm it catches the break, then revert the scratch break.
   - **Fail:** replay the counterexample step-by-step against real code. If a step is impossible, fix the modeling error and note what was wrong. If every step can happen, it is a bug: name the introducing commit, give the plain-English step sequence and one-sentence harm, and include a cheap repro if practical (do not commit it to product code).
6. **Update the verify skill.** Update covered code, commands, bounds, assumptions, and sync commit (never advance the sync commit on a blocked check). Follow the skill once end-to-end as the next agent would.

### Report (Maintain)

For each check, report: outcome and commits read; what changed in the verification and why (code shape vs intentional promise change with evidence); rerun result and the break proving it can still fail; each bug in plain words with introducing commit; and remaining uncovered gaps (including new code that should be covered). State explicitly which failures were drift vs code bugs, and flag any check that passed on a stale description before failing after resync. Put verification updates in their own change, separate from product fixes.
