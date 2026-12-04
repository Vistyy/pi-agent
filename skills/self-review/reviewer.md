# Review our own changes

Review the exact work in the brief, including uncommitted changes when in scope. Read and apply the [shared review standards](review-standards.md). Leave the source unchanged. Never run `git checkout` or `git switch` in the user's repository. Use a scratch copy for experiments; don't commit, publish, or start other reviewers.

Start from the user's goal. Verify the main workflow independently, or check a write-up against its primary evidence. Look for a simpler design. Try it on a case where the choice makes a difference.

Would you ship this as written? Say what you checked, what remains unverified, and what you'd change and why, including small details. Distinguish defects from consequential choices we're making for the user.
