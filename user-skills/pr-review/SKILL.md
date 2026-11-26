---
name: pr-review
description: Assess a selected pull request and draft feedback for the user to approve. Do not change the author's code or submit a review.
disable-model-invocation: true
---

# Review a pull request

## Scope and boundaries

Review any explicitly selected PR, independent of author identity. Match the selected PR's Files changed diff. For a GitHub PR, compare the merge base of the target tip and the PR head to the PR head, not the target tip directly to the head. Exclude unrelated local changes. If the selection is ambiguous, ask.

Keep the reviewed source unchanged. Do not apply fixes, switch the checkout, commit, push, submit a review decision or spawn reviewers. Keep drafts local. Save a pending GitHub review only when the user requests it and approves the exact text. Leave submission to the user. Owned temporary experiments are allowed.

Read the PR's source with `git show <sha>:<path>`, `git diff <base> <head>` or `git worktree add --detach <temp dir> <head>`. Never run `git checkout` or `git switch` in the user's repository.

For GitHub, read [GitHub review discussions and pending reviews](references/github-review.md) before reporting thread resolution status or saving approved feedback as a pending review.

## Finding threshold

Report consequential correctness concerns and design or maintainability problems with a concrete reading or maintenance burden. A quality finding does not need a runtime defect. Apply our preferences, but skip taste-only naming, formatting and minute polish that does not establish a consequential burden. Grounded conditional concerns need not be proved beyond doubt.

Read and apply the [shared review standards](../../skills/self-review/review-standards.md) before investigating the change.

## Return the assessment

Start with a short plain explanation of what the PR changes, the problem it addresses, and what accounts for most of the diff. For each finding, describe the concrete case that triggers it, what happens, and the consequence before the recommendation. Say whether the behavior is new in this PR or already existed, and give the ticket or pull request when the concern is already known.

In the first reply, give the full assessment with a short summary of every finding. When the user wants to go deeper, explain one finding per reply, starting with its concrete case.

Present findings under the PR threshold, ordered by consequence, with precise locations, rationale and proportionate improvement directions. Distinguish correctness concerns and design judgments. Group repeated instances and give representative locations. Include reviewed repository, PR, base and head, relevant sources, actual checks, observable results, material coverage limits and consequential open questions. Report partial coverage when access or time leaves selected areas unexamined.

Resolve investigated candidates into findings, non-issues or explicit limits. There is no finding quota or fixed output cap. Do not repeat reviews until "clean" or promise exhaustive correctness. No findings does not mean defect-free. Inspect code before adopting someone else's diagnosis. Assess other findings as claims, not votes. Compare confirmed concerns with existing human and automated PR feedback, including comments about the same failure at a different location. Attribute confirmed existing findings and distinguish them from new findings. Keep them visible in the overall assessment, but report only useful added evidence, corrections, or unresolved disagreements. Do not present an existing finding as newly discovered or draft another comment that repeats it. Do not treat agreement as evidence.

During discussion, keep reported findings in scope unless the user withdraws them or new evidence changes the conclusion. A request to explain or verify a finding is not a request to drop it. Explain any evidence-driven change.

Draft comments locally for new findings worth raising with the author. Use each draft as the wording of that finding rather than repeating it in a second list. If the user only wants an assessment, omit the drafts. Leave fixes to the author.

Draft review feedback as inline comments only. Add a review body only for a point that cannot attach to a diff line, and limit the body to that point, with no overview or praise. Attach a point about a file outside the diff to the nearest related changed line, including the old side of a deleted line.
