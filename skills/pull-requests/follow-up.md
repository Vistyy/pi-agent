# Follow up on a pull request

Never merge, enable auto-merge, deploy to production, bypass protections, or run `gh-axi stack submit` (always enables auto-merge) or stack merge.

## 1. Inspect and watch

Identify repo, PR, owning branch, base/head revisions, and dependent PRs (work lowest unmerged PR upward; re-read base after a parent merges). Use the [observer](references/watcher.md): `status` for one-shot checks, `wait --until review` for automated-reviewer readiness (`gh pr checks --watch` covers checks, not requested reviewers). Keep watches in the foreground unless a tracked completion-aware facility runs them.

## 2. GitHub Actions

Diagnose failing GitHub runs with `gh-axi run view <id> --log-failed` / `gh-axi run watch <id>` and inspect logs and tested merge refs before classifying. For transient failures, allow at most one authorized rerun before diagnosing further.

Before dispatching any authorized dev workflow, verify its trigger, ref, target environment, and side effects; confirm the resulting run matches the intended revision.

If a run is waiting on a protected GitHub environment, inspect its pending deployments with `gh api repos/OWNER/REPO/actions/runs/RUN_ID/pending_deployments`. Report the environment and run link. A pending check alone does not establish that approval is needed; leave approval to the user. Recheck the revision after any new push.

## 3. Triage review findings

Read the full review thread and cited code at the current revision before classifying:

- **Fix:** Evidence proves a real bug, security, privacy, data, or maintainability defect within scope. Fix on the owning branch, verify, and run `self-review` on the delta before pushing (confirm the exact push, including in `Drive` mode). When an external reviewer (human or bot like Bugbot/Copilot) catches a confirmed bug that slipped past our own checks or `self-review`, report it explicitly as an **escape** with its impact and why we missed it (missing rule, rule not followed, or unreviewed edit).
- **Dismiss:** Current code, callers, and contracts disprove the claim or show intentional scope. Never dismiss security, auth, billing, data, migration, or concurrency concerns without proof.
- **Ask:** Escalate product trade-offs, permissions, acceptable risk, or ambiguous requirements after resolving inspectable facts.

When authorized to reply or resolve threads, cite the fix SHA or concise disproof using body files or structured JSON payloads (never shell interpolation). Resolve a thread only once addressed or disproven.

Stop at the agreed endpoint, a human-only decision/approval, lost access, or explicit stop. If updating the PR body, follow [PR description](references/pr-description.md) and run `check-pr-body.py`.
