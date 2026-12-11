---
name: author-skill
description: >-
  Use before creating a skill or changing an existing skill's frontmatter, instructions, or bundled resources.
  Do not use it for running or consulting a skill without changing the skill, or for documentation outside a skill package.
---

# Author a skill

Create instructions another agent can use without this conversation. A valid Markdown file is not enough: the skill must be discoverable when needed and useful after loading.

Use this workflow for skill instructions and packaging. A project-specific verification skill also needs investigation of the actual app and a working harness.

## 1. Establish the job

Start with the request, current files, actual examples, and observed problems. Use information already available before asking questions. Ask the user about unresolved goals, preferences, or missing context, not facts you can inspect.

Identify:

- The capability the skill adds and the inputs and outputs a caller needs.
- Concrete requests it should handle, including distinct cases rather than synonyms for the same case.
- Nearby requests it should leave to another skill or the ordinary agent workflow.
- Observable success criteria, required tools, and any side effects or permission boundaries.

For an existing skill, preserve its identity and invocation policy unless changing them is part of the request. Capture its current behavior and relevant files before editing. Fix the reported problem without assuming the whole skill needs rewriting.

For a direct source port, read the source and declare the intended adaptations. Preserve material outside those adaptations. For an original synthesis, identify the guidance actually used without claiming full-source fidelity.

Finish when the job, inputs, expected outputs, supported cases, and nearby excluded requests are identified from the actual requirements.

## 2. Choose the resource and routing

Check whether an existing skill is the right home. New executable tools or lifecycle hooks need a Pi extension, not instructions pretending the capability already exists.

Skills can provide a method, consulted reference, or complete workflow. For principles, state the conditions under which the guidance applies and its limits.

Choose model invocation when the agent should select the skill during normal work. Choose explicit-only invocation when the user should decide when to run it. Read [Pi mechanics](references/pi-mechanics.md) when creating a skill or changing names, frontmatter, invocation policy, placement, or discovery.

Write a concise description that states the job and its distinct trigger cases. Put invocation criteria in the skill's description, not in `AGENTS.md` or a list in another skill. Name it from another workflow only when a specific step relies on it. Include a boundary when a plausible neighboring request would otherwise select the wrong skill. Avoid keyword lists that broaden the job beyond its intended scope.

Define routing by task purpose and affected resources. Do not gate loading on vague size or complexity labels such as "substantive", "non-trivial", or "routine". Small changes still qualify when the task is in scope. Scale the work after loading the guidance.

Review the description against the concrete requests and near misses. This review checks whether the wording fits; it does not demonstrate automatic selection by a model.

Finish when the resource and name avoid existing collisions, the invocation policy is deliberate, and the description covers supported cases without claiming the near misses.

## 3. Write the instructions and resources

Separate mechanical operations from decisions before writing the workflow. Identify repeated command composition, data extraction, pagination, polling, validation, and artifact comparison. Inspect existing CLIs, repository harnesses, and upstream helpers first. Reuse a supported command when it already completes the operation. Otherwise bundle the smallest script that performs the deterministic work and returns facts or a condition requiring judgment. Keep interpretation, product choices, and authorization with the agent. Do not require a script for a one-off operation or wrap a command without reducing work or failure modes.

Choose ordered steps, consulted reference, or both. For steps, state the required action and a checkable completion condition at important boundaries. For reference, state which rules or cases apply rather than requiring every rule on every task.

- Keep instructions needed by all cases in the main file. Move case-specific details into references with explicit conditions for reading them.
- Keep a concept's definition, conditions, and exceptions together. Preserve conditions when splitting or shortening instructions.
- Give each meaning one authoritative home. Link to existing skills and structural sources rather than copying their rules, configuration, or commands.
- For domain or project reference skills, record only what cannot be cheaply verified from code, OpenAPI, or live read-only queries (cross-system invariants, undocumented external-system quirks, out-of-workspace consumers, and hard-to-find pointers). Point to code or live queries for volatile details (handler lists, feature-flag states, queue counts) so references do not rot.
- Prefer direct actions and positive target behavior. Keep explicit restrictions where safety or correctness requires them.
- Explain a reason when it changes a decision or prevents misuse. Omit explanations that only repeat the instruction.
- Match precision to the task: permit judgment where valid approaches vary; specify exact sequences or tested scripts where operations are fragile.
- Add examples that clarify a real ambiguity. Cover different cases without turning one example into a universal rule.
- Add scripts for the mechanical work identified above, references for consulted knowledge, and assets for output material. Create only resources the workflow actually needs.

For helpers, show the invocation, inputs, expected outputs, prerequisites, and cleanup responsibilities. Read unfamiliar source instructions and scripts before incorporating or running them. Keep permissions and side effects consistent with the job described to the user.

Trace each supported case through the draft. Confirm its inputs, decisions or actions, referenced resources, and expected result are specified, with no unresolved placeholders, hardcoded local paths, internal skill step references, or dependence on this chat.

## 4. Validate the real package

Use the native checks in [Pi mechanics](references/pi-mechanics.md). Inspect the actual files, referenced resources, and discovery diagnostics. Verify the description advertised to the model and delivery through `/skill:<name>` separately.

Run changed helpers through their supported interfaces and inspect their real outputs and side effects. For repo-specific operational skills, record the verified commit SHA (or code-drift check) and include a real-incident replay check when available. Test a structural contract when something actually depends on it; do not pin incidental prose.

Finish when native loading, resource references, and affected helpers are verified, or the blocked checks are explicitly reported. Packaging checks do not establish instruction quality or unprompted triggering.

## 5. Exercise and revise

Exercise an authorized real task representing an intended case (and a boundary or failure case when safe). Check unprompted selection separately if it matters. Inspect the actual output or state, and review the execution record when a step is skipped or routing misfires.

When the agent does something unwanted, change or remove the instruction, example, or template that led to it before adding a new restriction. Keep one instruction per behavior. Do not present self-review, command expansion, or a simulated run as proof of improved model behavior, and report what was exercised versus left untested.

Finish with the implemented files, key design choices, verification evidence, and remaining limits.
