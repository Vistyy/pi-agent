---
name: principle-simplest-sufficient-solution
description: >-
  Use when designing, implementing, refactoring, or reviewing any code change, including tests and tools, and before adding a mechanism such as validation, hashing, retries, caching, configuration, modes, layers, or abstractions.
  Justify every part by this problem rather than general good practice, weigh it against its cost, and size the solution to the problem's lifetime, scale, and audience.
---

# Simplest Sufficient Solution

Every part of a solution must be justified by this problem, not by general good practice. Name the requirement it serves or the failure it prevents, and check that the failure can actually happen here. Weigh that against what the part costs: code to read and maintain, behavior to reason about, work at runtime, and decisions pushed onto users. Size the solution to the problem's lifetime, scale, and audience. When two options both solve the problem, choose the one with less to understand.

**Why:** A part that serves no need of this problem still costs reading, reasoning, and maintenance, and it hides the parts that matter. Agents add such parts easily because each one looks responsible in isolation.

**Other principles raise questions, not requirements.** Idempotency, boundary validation, or testing guidance can prompt you to ask what happens on a retry, on bad input, or after a later change. The answer justifies a mechanism only when that situation can actually occur in this system and matters. Then choose the smallest remedy for it.

**The problem sets the bar.** A one-off tool needs protection against data loss, not configurability, extensibility, or a broad test suite. A tool someone else runs should ask only for decisions that person must make; choose defaults for the rest. A long-lived service shared by several teams can justify more structure than a script.

**Practical patterns:**
- **Design for observed usage,** not speculative cases. Add no validators, parsers, guards, options, or modes the problem does not need.
- **Subtract before you add.** When changing a system, remove dead code, redundant validation, and obsolete modes first, then build on the simpler base.
- **Minimize the system, not just the diff.** When a requirement fits the current design, make the smallest change. When it does not, reshape the design as if the requirement had been there from the start, instead of bolting on a special case.
- **Keep call hierarchies flat.** If answering a question requires tracing through more than three files or layers, flatten it. A rich interface that hides substantial work is not a deep chain.
- **Make each decision once.** Give a repeated choice one source of truth.
- **Question the threading.** If a change needs a new signal passed through several types, schemas, or layers, look for a more direct path.
- **Avoid needless work.** Do not compare, hash, copy, or re-read data unless the problem needs it.

**Check before handing back:** Read the diff and name the reason for each part beyond the direct solution. Remove parts without one. If removing one would change agreed behavior, ask instead.
