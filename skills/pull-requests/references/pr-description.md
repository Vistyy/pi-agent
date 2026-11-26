# Write a PR description

Write for a reviewer who knows the project but has no conversation context. Lead with the supported effect and why the change is needed. Make the change understandable before asking the reviewer to inspect the diff.

## Select the drafting inputs

A PR is a shared engineering artifact, not a report to the person who directed the work. Before composing it, select the problem, behavior change, consequential decisions and verification claims a project reviewer needs to assess the diff. Draft from that selection and the final diff, not by shortening or copying a worklog.

For each detail, ask: does this help someone understand the change, assess its correctness or risk, or test or deploy it? If not, leave it in the private task record. The fact that a detail was important during the session does not make it relevant to the PR.

## Use the required structure

Inspect the repository's contribution instructions, PR templates, and supplied user notes. Choose the applicable template. If that choice requires missing human context, ask rather than guessing. Preserve required sections and fill them with relevant content. Mark a section not applicable only when policy allows it. Remove optional empty sections rather than filling them with unrelated text.

Without a required template, use a compact default: **What changes**, **Verification**, and **Review notes** when there is something consequential to review. These are fallback headings, not mandatory sections. Put the same content into the matching sections of a required template.

## Answer the reviewer's questions

- **What changes, for whom, and why?** State the supported user, caller, service, or maintainer effect in one or two sentences. Name the problem or requirement it addresses. Do not substitute a file inventory or an unsupported improvement claim.
- **How does the change achieve that?** Explain the smallest change shape that makes the effect clear. Group related behavior or responsibilities. Name real symbols and paths when they help locate the relevant code. Include an excluded behavior or scope boundary only when a reviewer might otherwise assume it changed.
- **What proves it works?** State the behavior observed in a reviewer-visible environment, such as a preview deployment, or state the tested local context when no deployment exists. Link a build when available. Include a coverage limit only when it qualifies a claim made in the PR. CI already shows test, formatting and analysis results, so do not restate them.
- **How can QA test it?** When the template asks for testing notes, describe the scenario to exercise in a deployed environment and the expected result. Do not tell QA to run unit tests or the PR pipeline.
- **What needs scrutiny?** Name consequential choices, affected contracts, concrete risks, and rollout or rollback constraints. Include a rejected alternative only when it answers a likely review question. Do not use a risk label in place of explaining what can fail.

Put essential information first. Keep supporting detail close to the claim or in a reviewer-accessible link. A long mandatory template may still need all its sections; brevity is not permission to omit material risks or required information.

## Choose evidence for the claim

Evidence is conditional on the change, not a universal screenshot or before/after requirement. For backend work, use relevant API responses, persisted state, job or queue outcomes, integration results, or measured service behavior. For a visible UI claim, screenshots can help. Execution evidence and images prove different things; neither has a universal rank.

Use before/after when the comparison explains a meaningful change and comparable observations exist. Record relevant workload and context for measured claims. For new behavior without a useful baseline, show its expected outcome and actual verification rather than inventing a before state.

Summarize verified outcomes, not the verification procedure. Name a failed or blocked check only when it still blocks delivery or weakens a claim in the PR. State that consequence and link an accessible check when available. Do not hide a material gap, but do not list unrelated untested workflows or resolved environment problems.

Leave these out of the body:
- Test, case and scenario counts, and formatter, whitespace or analyzer results.
- How tests were developed, such as regression cases failing before the change, mutation checks or test refactoring history.
- Local runs when a DEV observation or CI result covers the same claim.
- Checks the agent used to trust its own evidence, such as matching the deployed revision to the PR head.
- Pending or future work, such as results still running or later SIT and PAT acceptance. Update the body when results arrive instead.

For example, replace "All 591 worker unit tests and 126 component tests passed. All five new regression cases failed before the implementation. CSharpier passed. Build 204864 deployed the PR merge revision. SIT and PAT acceptance have not been verified." with "In DEV, a new-membership order completed and its Communications API call went through the internal APIM hostname." followed by the build link.

For example, replace a list of local setup failures, fixture counts, private evidence paths and unrelated untested integrations with: "DEV verification confirmed Customer-only account creation, stale-role removal on resync, and role preservation during PIN updates." That sentence supports the behavior claim without requiring knowledge of the author's session.

Use a visual only when it reduces the explanation a reviewer must reconstruct. Choose a small diff sketch, flow or interaction diagram, state transition, or responsibility tree. Keep only the boundaries needed to understand the change and place the visual beside the sentence it supports. Do not force a diagram, screenshot, or full code block into every body.

## Cut noise and check the artifact

After further verification, revise the evidence summary and its links. Do not append the execution record. Keep agent-specific authorization requirements out of reviewer and QA instructions.

Exclude the agent's work diary, implementation chronology, exhaustive file lists, raw logs, unrelated checks, repeated prose, and speculative claims. Retain enough context to explain unfamiliar behavior. Link durable evidence that the intended reviewer can access, not agent-local files or private session URLs. Sanitize sensitive logs, data, and images before authorized publication.

Before publishing or updating, run the bundled read-only check with Python 3:

```sh
python3 <skill-dir>/scripts/check-pr-body.py <body-file>
```

Resolve `<skill-dir>` to this skill's directory. The check rejects known agent-local filesystem paths and file URLs, test counts, formatter results, test-development history and pending-result notes. It allows repository source paths, API routes and localhost reproduction instructions. It catches only those patterns. Review the remaining relevance and link accessibility yourself. Use it on the complete body, including any preserved automated summary.

Read the body against the actual published diff and evidence. Check that the effect, scope, visual, template sections, and verification claims agree. Read it once without the conversation: can a reviewer identify what changed, why, what was verified, and what deserves attention? Remove text that does not answer those questions or satisfy a required section.
