---
name: qa
description: Verify a completed change as a user would and give a QA verdict backed by observed results. Use for a QA pass on a local build, installed app or named test environment. Not for reviewing a diff, authoring a project verification skill, or routine checks during implementation.
---

# Verify the completed change

Start with the task, the user's latest decisions, and the build they want verified. A local checkout with uncommitted changes is a valid target. Establish which artifact is actually running; a commit SHA alone doesn't identify a dirty build. No PR or deployment is required. Self-review inspects the change; QA exercises it. Neither verdict stands in for the other.

## Choose scenarios from the task

Read the change, relevant tests, and the project's verification instructions. Identify what the automated checks already establish and what someone still needs to see on the real surface. Don't repeat every unit-test permutation through a UI.

For each distinct requirement, name the starting state, user action, expected result and where to observe it. Include a nearby behavior that should still work. Add failure, cancellation, retry, stale state, or input-device cases when the changed path makes them plausible. For example, after cancelling removal of a saved item, reopen the list and check the item is still there; a dismissed dialog alone proves less.

## Exercise the build

Use the project's existing verification skill or harness, and the tool that can see the claimed outcome. A host-rendered layout can establish layout; an Android Back gesture needs Android. For an async change, drive the producer and observe the consumer's result. A direct call to the consumer proves only that part. Record where fixtures, mocks, or a different build limit the claim.

Prefer disposable local state. Before writing to a shared system, identify the target, exact operations, maximum counts and downstream effects, and wait for confirmation. Don't use private data or publish evidence to make a local scenario pass. If access or a prerequisite is missing, continue with independent scenarios and identify the gap.

## Show the result

For each scenario, record the expected and observed result on the named build. Use the evidence that settles it: a reopened record, command output and saved file, screenshot for appearance, or recording for a transition. For a rejected action, check that the destination did not change. Save decisive artifacts in a private local directory that survives teardown. Redact secrets and remove test data or processes you created when no longer needed.

Lead with **passed** when the required scenarios were observed, **failed** for an observed contradiction, **partial** for mixed verification coverage without a confirmed failure, or **blocked** if the core workflow could not be exercised or observed. Give the shortest repro for a failure, links to the evidence, and any unverified behavior. Report locally, without posting a comment or turning QA into another code review.
