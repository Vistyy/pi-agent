---
name: eval
description: >-
  Design or run evaluations of agent behavior on real tasks. Use to measure capabilities, compare instruction, skill, prompt or workflow variants, or check for behavioral regressions. Skip ordinary software tests.
---

# Eval

Start with the decision: measure an existing capability, compare alternatives, or protect established behavior. For a design request, deliver the proposed cases, checks and decision rule without running trials.

## Check authorization

Before preparing environments or launching trials, agree on the tasks, comparisons, models and run or cost limit. Otherwise propose the evaluation, purpose and expected effort or cost, then stop. Editing instructions, evaluating them and adopting a candidate require separate approvals.

## Design the evaluation

1. State what a user should experience. Separate observable outcomes, mandatory actions, and unwanted side effects. Use traces to explain results; accept alternative solutions unless the method itself matters. For a skill, separate natural selection (including false triggers), performance when explicitly invoked, and added value over doing the task without it. Test only the questions needed for the decision.
2. For comparisons, freeze complete variants and exact diffs. When guidance may be causing harm, try removing or narrowing the suspected rule before adding another. If the source is unclear, test without the relevant custom layer where safeguards allow. Isolate a rule before attributing a whole-layer difference to it.
3. Choose realistic tasks that distinguish good judgment from ignoring or overapplying the guidance. Pair intended uses with near misses where applying the rule would hurt. Include a different but valid way to meet the goal and ordinary work at risk. Target rare requirements directly. Include the incident that prompted the change and fresh cases. When iterating, reserve unseen tasks for confirmation; once used for tuning, treat them as development cases. Keep useful failures as repeatable regression cases.
4. Define independent checks before running. Prefer executable checks of actual state. Verify the task is solvable from what participants see. Before trials, test the grader against a valid alternative and a convincing failure, such as superficial compliance. State the observable difference it must catch. Keep subjective criteria reviewer-only. Anchor them with examples, calibrate against human judgments when available, and allow insufficient evidence. For pairwise judges, check for order and verbosity bias.
5. Set the decision rule and what would leave it unresolved. Choose first-attempt success, consistency across attempts or best-of-several according to how results will be used. When consistency matters, repeat a preselected subset in fresh matched sessions even if the first results look clear. For each repeated case, report how often the behavior occurred (e.g. 2/3). Flag cases that switched, even if overall rates match. Start with the smallest informative comparison. Tie thresholds to user needs or baseline evidence; if unknown, report trade-offs instead of inventing cutoffs.

## Run and assess

- Reuse native sessions and project verification harnesses. Match model, tools, harness, starting artifacts and inputs except for the declared change. Verify effective instructions, including skill discovery and loading. Keep live instructions untouched. Give each attempt a fresh session and isolated writable location with neutral names. Present ordinary requests without the rubric, solution, experiment framing or other runs. Keep grader materials inaccessible.
- Stay within approval. Sequential runs are valid. Record inputs, settings, outputs, usage, failures and interruptions. Separate blocked observations from behavioral failures. Never silently replace trials or drop unfavorable evidence.
- Read each artifact, verify outcomes through supported interfaces and inspect the relevant active-branch transcript for actual instructions and behavior. Do not rely on self-report or search unrelated private histories. If available and authorized, use an independent judge with sanitized labels and the same rubric. Review verdicts and investigate disagreements; disclose missing calibration or independent judgment.
- Report variants and diffs, tasks, checks, per-task results and variability, failed runs, judging method, evidence paths and limits. Separate measured costs from quality. Distinguish improvement, regression, no regression detected at lower cost and insufficient evidence. Prefer simpler options meeting tested requirements. No detected effect doesn't establish uselessness. Scores don't decide preferences or safety requirements. Recommend without applying.
