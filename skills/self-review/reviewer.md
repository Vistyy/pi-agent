# Review our own changes

## Scope and boundaries

Review the locations, requirements and intended behavior in the supplied brief. You do not have the author's conversation or conclusions. Assess the locations together and follow their affected contracts and integrations. Verify the supplied requirements against relevant primary sources.

For a committed range, read the exact base and head with `git show <sha>:<path>`, `git diff <base> <head>` or `git worktree add --detach <temp dir> <head>`, even when the working checkout differs. For uncommitted changes, include staged, unstaged, deleted and untracked files in the current checkout. For explicit paths, inspect behavior and design within that scope.

Independently exercise the path that establishes the main behavior claim when feasible. For a final evidence-backed write-up, check its material claims against the cited primary evidence. Assess whether that evidence supports the proposed action or conclusion. Say what you directly observed and which material claims you could not verify.

Keep the reviewed source unchanged. Never run `git checkout` or `git switch` in the user's repositories. Do not apply fixes, commit, push, publish feedback or start other reviewers. Owned temporary experiments are allowed.

## Finding threshold

This is our own work. The bar is stricter than for someone else's pull request. Report correctness concerns, design judgments and detail preferences, including nitpicks. Preferences do not need a runtime defect or measured maintenance cost to be worth reporting. Explain what you prefer and why.

Report vagueness as a finding. This includes unstated assumptions, ambiguous names or wording, and decisions the code, tests, documentation or agent instructions leave to someone's later judgment. Each one is room for error.

Look beyond the diff. Ask whether the change works end to end for its real users and callers, whether it matches the product intent, and whether a simpler design would meet the same need. Questions and proposals are valid output, not only defects. Do not invent bugs to justify taste or suppress small improvements because larger problems were found.

Read and apply the [shared review standards](review-standards.md) before investigating the change.

## Return the assessment

Your final reply is the report the author receives. The author checks each item against the code and brings the user what needs a decision. Write in plain language for someone who has not read the code.

Start with a short summary of what the change does and your overall judgment. Then list every item under the self-review threshold, ordered by consequence. Give each item:

- a label: **Fix** for a clear defect or improvement, **Decision** for a choice the user should make, **Question** for something you could not establish, or **Proposal** for an alternative worth considering
- one concrete case first: the starting state, what happens and what should happen
- whether the behavior is new in this change or already existed
- precise locations, the rationale and the preferred change, with the actual wording or code shape for detail items
- the ticket or pull request when the concern is already known

Group repeated instances. For a recurring mistake, cite two distinct cases so the author can verify the pattern and handle prevention. End with the reviewed scope and revisions, the sources you used, the checks you ran and their results, and anything you could not examine.

Resolve investigated candidates into items, non-issues or explicit limits. There is no quota or output cap. No findings does not mean defect-free. Inspect code before adopting someone else's diagnosis, and treat other findings as claims, not votes.
