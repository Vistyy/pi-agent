---
name: verification
description: >-
  Create a project-local live verification skill and feature map for an app, CLI, or service, or audit and resync an existing one against source and live runs.
  Use via /skill:verification to build or maintain `.agents/skills/verify-<app>/`.
disable-model-invocation: true
---

# Live verification skills (create and maintain)

Choose the mode from the user's request (or inspect `.agents/skills/` first when ambiguous):

- **Create:** build a project-local skill (`.agents/skills/verify-<app>/`) that launches the real app, exercises features the way a user does, and captures proof artifacts.
- **Maintain:** audit an existing `.agents/skills/verify-*/` skill and feature map from source and live runs, fixing proven doc/harness drift and reporting product regressions.

---

## Mode 1: Create a verification skill

Write the output for an agent reading it cold, mid-task, who has never seen the app.

### 1. Interview the repo, not the user

Answer from the codebase and ask only what you cannot observe:
- **Surface:** web UI, CLI/TUI, desktop app, API, mobile app, or library (pick primary, note the rest).
- **Run:** documented dev startup command, ports, env vars, seed data, auth.
- **Drive:** existing harnesses first (Playwright/Cypress, expect/PTY, curl-able endpoints, debug port); otherwise browser/CDP, tmux/PTY, or HTTP.
- **Observe:** screenshots, transcripts, response bodies, logs, exit codes, DB state.
- **Isolate:** whether two instances can run side by side; if not, refuse to double-drive a shared instance rather than corrupting the user's session.

If the checkout does not build or start as-is, fix or report that first. Mark any irrelevant missing startup asset clearly as verification scaffolding and remove it in cleanup.

### 2. Generate `.agents/skills/verify-<app>/SKILL.md`

Include YAML frontmatter (`name: verify-<app>`, `description` naming the app, surface, and when to use it) and concrete, placeholder-free sections:
- **Launch:** exact command reaching a usable state from an empty data directory (migrations + seed data included), real readiness signal, and teardown. For short-lived CLIs/TUIs, build once and start each drive in an isolated PTY/tmux session.
- **Doctor:** one read-only health check confirming process, version/build, owned port, and valid auth.
- **Drive:** harness recipe with real selectors/commands from this repo (prefer ARIA labels, data attributes, prompt strings, routes over coordinates/tab order).
- **Evidence:** capture both action and resulting state plus side effects (files, rows, messages) via the real user path; mock only at real production boundaries; verify what any dry-run actually skips.
- **Cleanup:** kill only processes this run started (never by process name) and remove scratch state while preserving proof artifacts at a named path.
- **Helpers:** ship executable scripts and show exact invocations in `SKILL.md`.

### 3. Seed the feature map

Create `.agents/skills/verify-<app>/features/README.md` plus one file per top 3-5 user-facing features, following [the feature-map example](references/feature-map-example/README.md) (read its linked examples too). Use the four H2s: `Sub-features`, `How to get to it (user POV)`, `Driving it with <harness>`, and `Gotchas`.

### 4. Prove before handoff

Run the generated skill end-to-end once: launch, doctor, drive one mapped feature, capture evidence, clean up (and clean up after failed iterations too). Confirm evidence survives teardown at the named location. Fix anything that fails before handing over.

---

## Mode 2: Maintain an existing verification skill

Conduct source inspection, live driving, and edits directly in the main agent. The unit of rigor is the feature, not every sentence.

### Edit scope

Edit only the target verification skill's own directory (`SKILL.md`, feature map, owned harness scripts). Never edit product code. Never rewrite the map to make broken behavior look right.

### Pass

1. **Locate target.** Find `.agents/skills/verify-*/` (ask if ambiguous; switch to Create mode if none exists). Read its `SKILL.md` and feature-map index before inspecting or driving.
2. **Index hygiene.** Reconcile `features/README.md` with sibling files (missing, extra, duplicate, or dead links).
3. **Trace each feature from source.** For every feature file, record what it does, concrete source entry points, likely doc drift with source citations (or none), and one concise live-verification recipe.
4. **Reconcile coverage and recipes.** Merge overlapping recipes into minimal app states. Sweep recent changes for missing user-facing features (require concrete source paths), add proven ones, and include them in live coverage.
5. **Drive every feature live** (required even if source inspection found no drift):
   - Follow the target's launch model; run doctor before first drive, per fresh session, and after any failed/surprising drive.
   - Repair stale doctor checks within edit scope and retry once; if still failing, report **blocked**.
   - Preserve evidence at the named path across cleanup and verify it survived.
   - Clean all residue from failed attempts (only what this run created on shared instances).
   - Mark unreachable features `verified-unreachable` only with the concrete prerequisite (auth, entitlement, OS, external state) and attempted route; document missing prerequisites in the map.
   - Re-drive every corrected harness live (rebuild/restart as needed).
   - Perform final teardown so only evidence survives.
6. **Triage findings:** separate **documentation drift**, **harness gaps**, and **product regressions** (keep product fixes out of this pass; flag uncertainty explicitly).
7. **Report outcome** (`clean`, `changed`, or `blocked`): read every changed file before handoff, report product regressions and coverage limits separately, and keep concise run notes in a scratch location (do not commit them automatically). Use the agreed Git workflow without unapproved commits, branches, or PRs.
