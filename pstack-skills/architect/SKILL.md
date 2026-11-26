---
name: architect
description: >-
  Use before choosing or implementing a design that changes data shapes, function contracts, or module boundaries.
  Also use when asked to design, sketch an architecture, or compare design alternatives before coding.
  Ground the affected system and derive types and interfaces from caller usage.
---

# Architect

Unless the user has specified the exact change, agree on the problem, who it affects, the constraints and what counts as done. Record that agreement in the task worklog. Use [How](../how/SKILL.md) to trace the existing system where the change will fit. If ownership or layering will change, find out why the current boundary exists before replacing it.

**Start with caller code, not type declarations.** Write realistic examples of what callers would import, pass and receive. Include callers whose needs differ. For example, if a sidebar and a modal will share a chooser, show what each host does on selection and dismissal. Derive the data structures, signatures and module boundaries from those examples. If a caller must learn the implementation to use the interface, revise the interface, not the example.

When a choice depends on what using the product feels like, use [Prototype](../prototype/SKILL.md) to let the user try different directions before committing to a design. When different code designs could work, sketch genuinely different shapes against the *same* examples. Trace the main reads and writes through each. Show which constraints each satisfies, what it hides from callers, and what complexity it leaves them. Choose the internal design when the constraints settle it. Recommend a direction when the remaining trade-off is about the experience, and leave that choice to the user. If a constraint rules out the alternatives, name it rather than inventing a competitor. These are your comparisons, not independent reviews.

Check the decisions that apply to this change:

- Group code by the decisions it owns, not just the order in which it runs. Keep a layer that owns policy or translates a representation. Remove one that only forwards the same arguments. Parse and validate external data at the boundary. Keep business rules independent of framework wiring and keep wire and storage details out of the public interface. Enforce private boundaries with the language or build system.
- Give each fact one owner. Derive other views from it, or check for disagreement at build time. Encode invariants in types where possible. Do not revalidate a guarantee already established at the boundary. Keep mutable state within the smallest scope that owns it.
- If two actors publish independent results, give each its own write target and combine them when reading. If they must update one shared value, enforce exclusive ownership or serialize the writes. For operations that can retry, apply the retry checks in AGENTS.md.
- When replacing an internal API, identify and migrate its callers and remove the redundant path in the same change. First establish that no external caller needs the old contract.

Show the proposed usage, the reason for the choice and the first implementation step. Bring the user decisions that change what a caller or operator can do. Choose internal defaults yourself. If the user objects, address the objection before proceeding. Do not carry a rejected choice into the next sketch without explaining why. If independent callers need the same workaround, cast or knowledge of internals, revisit the design with that constraint and redo the sketch. One unusual input alone is not evidence that the design is wrong.
