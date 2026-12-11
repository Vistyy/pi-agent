# Run the PR observer

Requires Node 22+ and authenticated `gh`. Read-only. Replace `<skill-dir>` with this skill's directory.

```sh
node <skill-dir>/scripts/watch-pr.mjs status --repo OWNER/REPO --pr NUMBER
node <skill-dir>/scripts/watch-pr.mjs wait --repo OWNER/REPO --pr NUMBER --timeout 300
```

Add `--until review` when targeting human-review readiness (ignores missing approving review and the merge state it blocks). Repeat `--pr` for explicitly requested PRs. Defaults: 300s timeout, 30s interval (max 86400s); set the calling tool's timeout above `--timeout`.

Use repeatable `--ack <key>` (`<threadId>`) to keep waiting while checks or unknown readiness are still pending after triaging an item (pair with `--until review` when awaiting human approval). Any new unacknowledged thread still exits `ATTENTION` immediately; acknowledged items still block `READY` once nothing is pending.

## Exit codes and result fields

Emits one terminal JSON object (`kind`, `rows`).

| Kind | Exit | Action |
|---|---|---|
| `STATUS` | 0 | Read `assessment`; exit 0 is not readiness. |
| `READY` | 0 | Confirm task verification before reporting merge-ready. |
| `ATTENTION` | 2 | Investigate failures, threads, or changed revisions. |
| `ERROR` | 3 | Diagnose query/access error (stops after 3 consecutive failures). |
| `TIMEOUT` | 4 | Re-read current state before resuming a still-requested watch. |
| `ENDED` | 5 | Merged or closed; reassess dependencies. |
| Usage / Interrupted | 64 / 130 / 143 | Fix options or re-read state before resuming. |

`READY` requires open non-draft PR, known `MERGEABLE` state, head not behind base (`behindBy`), no unresolved threads (including outdated), no failed/pending checks, no `pendingBotReviewers`, all required checks reported (`missingRequired` empty), no changes requested, and (on default `merge` endpoint) `CLEAN` merge state with required reviews. Skipped/neutral checks stay distinct from success.

GitHub Actions jobs appear as checks. For a waiting or failed job, use its run link and [GitHub Actions follow-up](../follow-up.md) to inspect the cause. The observer does not approve environments or dispatch workflows.

Re-read full threads before classifying — observer excerpts are not enough, and changed revisions invalidate prior checks. See [scripts/README.md](../scripts/README.md) when editing the helper.
