---
name: principle-experience-first
description: >-
  Use when deciding product scope or what a user, reader, API caller or maintainer needs to understand, choose or do. Apply it when a requirement challenges the design, a workflow asks for another step, related views feel inconsistent or a control seems to need instructions.
---

# Experience first

Choose user delight over implementation convenience. Start with one person's task: what do they already know, and what should they be able to do or understand? If making their task easier shifts work to someone else, such as an API caller or the next maintainer, weigh that person's experience too. Ship fewer, polished features rather than more features that only just work.

When a new requirement breaks an assumption behind the design, ask: **If we'd known this from the start, would we still design it this way?** Reconsider the choices themselves before adding another option. Offer choices as alternatives only when they answer the same question. When one value determines another, ask for the one the person knows. Show the result where they can correct the input. Don't infer a preference they haven't expressed.

Before adding a control, step or explanation, ask: **Could we remove something instead without losing useful control?** If Next accepts the value and Confirm only accepts it again, drop Confirm. Keep it when it authorizes a separate action, such as publishing a draft, or lets the person catch a costly mistake. In a report, put the conclusion beside its evidence rather than asking the reader to reconstruct it.

Make the interaction clear before adding instructions. If someone can't tell which values are selectable, improve the control before adding "Tap a number." Keep labels, units, accessible names and words that explain a consequence or help someone recover. Remove text that only repeats what the control already communicates.

Try the whole task, including correcting a mistake. Compare neighboring views: can someone who learned where to find and change a value on one screen recognize it on the next? An age field and a weight field can use different controls for different precision. Give the current value a consistent place and emphasis unless the task calls for a difference. When the choice depends on how the interaction feels, use [Prototype](../../pstack-skills/prototype/SKILL.md) to try its transitions, feedback and error states.
