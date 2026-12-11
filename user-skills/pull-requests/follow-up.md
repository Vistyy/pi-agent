# Follow up on a pull request

Never merge, enable auto-merge, deploy to production, bypass protections, or run `gh-axi stack submit` (always enables auto-merge) or stack merge.

## 1. Inspect and watch

Identify repo, PR, owning branch, base/head revisions, and dependent PRs (work lowest unmerged PR upward; re-read base after a parent merges). Use the [observer](references/watcher.md): `status` for one-shot checks, `wait --until review` for DEV deploy and automated-reviewer readiness (never an ADO-only loop or `gh pr checks --watch`, which miss bot reviewers and environment approvals). Keep watches in the foreground unless a tracked completion-aware facility runs them.

## 2. Checks and authorized environment approvals

Diagnose failing GitHub runs with `gh-axi run view <id> --log-failed` / `gh-axi run watch <id>` and inspect logs and tested merge refs before classifying. For transient failures, allow at most one authorized rerun before diagnosing further.

Before dispatching any authorized dev workflow, verify its trigger, ref, target environment, and side effects; confirm the resulting run matches the intended revision.

For **Azure DevOps environment approvals** (only when explicitly authorized for the current PR head): confirm BOTH that the build belongs to the current PR head (`az pipelines runs show --id <buildId>`, field `triggerInfo."pr.sourceSha"`) AND that the stage targets the authorized environment (stage name alone is not proof). Prefer a workspace helper when available (e.g. `tgg_ado.py`), or PATCH via body file:

```sh
printf '[{"approvalId":"%s","status":"approved","comment":"%s"}]' <approvalId> "<PR URL> <head SHA>" > <body-file>
az rest --method patch --resource 499b84ac-1321-427f-aa17-267ca6975798 \
  --url "<organization>/<project>/_apis/pipelines/approvals?api-version=7.1" --body @<body-file>
```

A new push cancels or supersedes prior approvals. Record run IDs, tested/deployed revisions, and outcomes; reassess verification whenever head or base changes.

## 3. Triage review findings

Read the full review thread and cited code at the current revision before classifying:

- **Fix:** Evidence proves a real bug, security, privacy, data, or maintainability defect within scope. Fix on the owning branch, verify, and run `self-review` on the delta before pushing (auto-push non-force only in explicit `Drive` mode; otherwise confirm before pushing). When an external reviewer (human or bot like Bugbot/Copilot) catches a confirmed bug that slipped past our own checks or `self-review`, report it explicitly as an **escape** with its impact and why we missed it (missing rule, rule not followed, or unreviewed edit).
- **Dismiss:** Current code, callers, and contracts disprove the claim or show intentional scope. Never dismiss security, auth, billing, data, migration, or concurrency concerns without proof.
- **Ask:** Escalate product trade-offs, permissions, acceptable risk, or ambiguous requirements after resolving inspectable facts.

When authorized to reply or resolve threads, cite the fix SHA or concise disproof using body files or structured JSON payloads (never shell interpolation). Resolve a thread only once addressed or disproven.

Stop at the agreed endpoint, a human-only decision/approval, lost access, or explicit stop. If updating the PR body, follow [PR description](references/pr-description.md) and run `check-pr-body.py`.
