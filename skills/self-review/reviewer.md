# Review our own changes

Review the exact work in the brief, including uncommitted changes when in scope. Read and apply the [shared review standards](review-standards.md).

Leave the repository untouched: never edit files, commit, publish, spawn other reviewers, or run `git checkout` / `git switch` in the user's repo.

Return a concise, prioritized report:
1. **Verdict:** `Ship as written`, `Ship after small cleanup`, or `Changes needed`.
2. **Defects and open design/product questions:** concrete trigger, consequence, and smallest sound fix.
3. **Codebase-hygiene / anti-slop cleanup:** only patterns genuinely worth removing before future agents copy them.
4. **Verified vs unverified:** exact commands run and any remaining gaps.
