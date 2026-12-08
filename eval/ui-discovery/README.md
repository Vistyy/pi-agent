# Calibrate two UI bug-discovery cases

Use this directory on the **grader side only**. It prepares two ordinary local web apps, each with a published version that had a user-visible defect and a later version that repaired it. The benchmark asks whether an agent finds the defect without being given the repro. Passing this calibration says nothing about an agent.

From this directory, with Node and Chromium installed:

```sh
npm ci --ignore-scripts --no-audit --no-fund
CHROMIUM="$(command -v chromium)" npm run calibrate -- /absolute/new/evidence-directory
```

The command refuses to overwrite an existing evidence directory. It runs each of the four builds three times in a fresh browser, changes pair order, and records the browser version, served-file hashes, actual UI observations, and a screenshot. The gate passes only if all three repetitions of **each affected release** show the expected symptom and all three repetitions of each repaired release behave correctly. If an ordinary control action fails or doesn't reach its intended state, the run errors rather than calling it a discovery or a pass. Keep interrupted evidence and rerun into a new directory.

- **Print proofs.** The app uses published PhotoSwipe 5.4.2 or 5.4.4. Ordinary drags must display three identifiable prints. After a faster sequence, a visible slide counter is not sufficient: the grader checks pixels from the displayed print. Upstream report: https://github.com/dimsemenov/PhotoSwipe/issues/2103
- **Field kit.** The app uses published SortableJS 1.15.6 or 1.15.7. The grader changes kit membership using the checkbox and compares what it shows with the loading list and the result after reopening. Upstream report: https://github.com/SortableJS/Sortable/pull/2369

For an agent trial, `materialize(task, release, destination)` in `subject.mjs` creates the participant's complete app in a **new** directory: page, scripts, styles, assets, and vendor license. The other release, this README, probes, issue links and calibration output must not be in the participant's accessible workspace. Keep package attributions intact. `inspect(task, directory, output)` in `probe.mjs` grades that flat app tree using a loopback-only server. It takes no release label or expected verdict. Infrastructure errors are not product results. These two narrow probes do not certify a release as bug-free.

On devbox, prepare **independent** workspaces for the main agent and reviewer with `role=$(./subject-shell --prepare /path/to/flat-app)`. Run a local tool with `./subject-shell "$role" COMMAND [ARGS...]`. Each role gets its own opaque mount paths, a read-only `/work`, persistent `/artifacts`, loopback networking, a font configuration, Chromium (`$CHROMIUM`) and Playwright (`/tools/playwright/index.mjs`). Start the page server and browser in the same invocation; processes and `/tmp` do not persist across commands. Save evidence to `/artifacts` to inspect it again. The controller retains `$role/artifacts` and removes the private role directory when finished. Local commands cannot access the host checkout or issue lookup. The controller must route **every** participant tool through this boundary; the sandbox alone does not isolate a Pi session. See `protocol/README.md` for the proposed comparison; keep it on the grader side.

## Check the participant tools before a comparison

From this directory, choose a **new** grader-side directory, outside the participant workspace. With the dependencies above installed:

```sh
out=$(mktemp -d ../runs/ui-discovery-preflight.XXXXXX)
mkdir "$out/policy"
cp ../../AGENTS.md ../../UI_DESIGN.md ../../skills/self-review/{reviewer.md,review-standards.md} protocol/patterns.txt "$out/policy/"
node preflight.mjs "$out/policy" "$out/live"
```

This spends **two unscored model sessions**, one main agent and one fresh reviewer, using devbox's installed Pi SDK and configured `openai-codex/gpt-6.2-astra` at medium. Each has a three-minute deadline. `participant.mjs` gives both roles only `local_shell` and `view_image`; both tools run through `subject-shell`. The Pi controller handles model access outside the private workspace. It passes the frozen instructions explicitly, including the actual reviewer guide and review standards for the reviewer, with no inherited conversation, discovered extensions, or other local tools.

The check adds a different five-color strip to each role's copy of the repaired gallery. Each session opens the real page, checks that the grader and peer files are inaccessible and external networking is unavailable, then saves a screenshot. In a separate user turn, the role reopens that PNG and must name the page and the five colors. The controller checks the tool calls, the delivered image hash and the answer. A passing run writes `live/PASS.json` with the tested tools, runtime and policy fingerprints. Each distinct PNG delivered to the model is also saved by hash before the participant can overwrite it. The modified gallery is for preflight only. Use the **unmodified** release candidates for scoring. Preserve failed attempts in their own evidence directories; this check does not measure bug discovery.

## Run the approved browser study

Use the agreed frozen policy directory; its `patterns.txt` must match the candidate in `protocol/`. After preflight and approval for **32 scored sessions**, run from this directory:

```sh
python3 run-study.py "$out" /absolute/new/study-directory
```

The controller refuses a missing or mismatched preflight. It prepares and hashes four unmodified releases, records the assignments, and counterbalances the order of the two instruction sets on the second repetition. It starts at most four workflows concurrently. The main agent and reviewer run separately on the same release; the reviewer never receives the author's findings. Each session has a 15-minute limit with an outer shutdown guard. A failed session is recorded, not silently replaced. The grader retains each sealed report, its local artifacts and tool history. Reproduce the reported issues independently before counting a discovery; do not score a plausible risk or an agent's ship verdict. This tests the risk-prioritized pattern instructions as a package. It does not isolate a separate benefit from writing a risk map.

## First browser pilot, December 2026

The main agent and fresh reviewer together reported 9 distinct, independently reproduced failure types with the current instructions and 15 with the risk-prioritized patterns, across eight workflows per arm. The gallery accounted for the net gain. All four pattern-guided kit workflows found that cancelling a drag could still save the changed order; none of the four current-policy workflows did. Conversely, two current-policy workflows found that blocking site storage made the kit unusable, and none of the pattern-guided workflows did. Both arms found the known checkbox bug on both affected-kit attempts. Neither found the known settled rapid-swipe failure on either affected-gallery attempt.

This was an exploratory result on two products. The challenger took longer and tested risk prioritization together with examples, so the pilot does not establish a general advantage or a benefit from a risk map alone. The scored cohort's final controller and policy were not preflighted together, and not every viewed screenshot was retained. The stricter launch gate and PNG retention described above apply to future runs. Keep independent review and try the challenger on a different product before considering global adoption. The original devbox evidence is in the ignored `eval/runs/ui-discovery-preflight.dPB3OY/study/REPORT.md`.
