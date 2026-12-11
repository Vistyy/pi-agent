# Write a PR description

Write for a reviewer or review bot with no conversation context. Follow the repository PR template (or fallback headings **What changes**, **Verification**, and **Review notes** when none exists). Keep each section crisp (1–3 lines) so it gets read.

- **What / Why / How:** State the user or service effect, why it is needed, and the smallest change shape with key symbols/paths. Mention concrete risks or rollout constraints only when relevant.
- **Visual diff cards (optional):** When a PR changes a contract, schema, DI graph, or IaC module where a visual beats prose, if `projections` is available, generate a focused card with `projections compare <base>..<head> -p <id> --png <file>` (or `--frames <dir> --fps 6` + `ffmpeg` APNG on small animated graphs; skip raster export on very large 300+ node graphs). Attach only when the user confirms the file and destination.
- **Evidence / Verification:** State the observed outcome in a reviewer-visible environment (e.g. a GitHub Actions run and the behavior it exercised), or tested local context if no deployment exists.
- **How to test (QA):** Describe the scenario and expected result on the named build, local or deployed. Never tell QA to run unit tests or CI.

**Leave out of the body:** test/case counts, formatter or analyzer results (CI shows these), red-green or mutation-check history, local runs already covered by CI, SHA-matching self-checks, agent-local paths or session URLs, and pending future work.

Before publishing or updating, run the bundled read-only checker:

```sh
python3 <skill-dir>/scripts/check-pr-body.py <body-file>
```

Check the final body against the actual diff so every named type, behavior, and claim matches.
