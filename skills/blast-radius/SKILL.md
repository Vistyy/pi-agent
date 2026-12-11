---
name: blast-radius
description: >-
  Use for "blast radius of X", "what could this break", reviewing a change whose effects beyond the diff are uncertain, or before changing shared contracts/OpenAPI, Service Bus messages, Terraform/App Config, auth/status lifecycles, or shared libraries.
  Trace downstream contracts, lifecycle timing, and pinned dependencies, then test the safety-critical assumptions against real code.
  Report confirmed, cleared, and unproven risks.
---

# Blast radius

Investigate the change yourself. This is not an independent review. Use scratch tests if needed, but do not change product code or publish findings.

1. Read the diff against the intended behavior. For each material risk, trace what must happen, in what order, and who would see the result. Look beyond direct callers: an exported column can be a workbook's input, and moving cleanup past a callback can change what the callback sees. An empty symbol search does not rule out either dependency.
2. Identify the fact that would confirm or rule out each failure. If it depends on a library, read the exact version and patches the app ships. Run a check against the real code for safety-critical assumptions. For a claim about application behavior, exercise the affected workflow through its supported entry point. A library test alone does not show what happened in the app.
3. Separate confirmed failures, risks the evidence rules out, and unresolved concerns. Cite the source location or runnable check. Say what you read, ran, or observed and what it establishes for that particular path. Explain the consequence and how likely it is only as far as the evidence supports. If a check was blocked, say why and name the smallest check that would settle the question before merging.
