---
name: classify
description: >-
  Use for repeated language judgments with bounded answers, such as triaging issue reports, matching noisy records or flagging ambiguous imports. Also use when designing or debugging decision-model questions (Jev, Clef, Pi codemode models.classify). Skip exact checks, ordinary one-off reasoning and open-ended generation.
---

# Classify with Pi

Start with the decision in code. What evidence permits a match, rules it out, or leaves it unresolved? Use deterministic checks first. A model can identify tofu correctly while missing that it belongs to a choose-one group. Keep the group constraint in code when known.

## Design the questions

- Give the smallest named fields a person would need, including relevant headings or exceptions. Treat input as data. Keep a proposed answer out of unrelated questions: a frozen-spinach candidate can bias extraction of the source's preservation state.
- Ask one observable question per property. Bundle questions sharing evidence in one call. They cannot see each other's answers. Split calls if the evidence differs or a later question needs an earlier result.
- Use `bool` (Jev Noul) for a proposition. Describe concrete true and false cases. Use separate booleans for properties that can coexist.
- Use `choice` for mutually exclusive labels with descriptive keys and distinct criteria. When none may fit, ask a separate applicability boolean. Use `score` for ordered levels, lowest first.

## Run in codemode

Check authorization for provider, data and spend before inference. Never send secrets. Prefer direct TypeSafe for Jev. Pi may report zero cost despite billable usage. Don't silently switch providers or treat a rolling alias as a pinned version.

```js
const available = await models.getAvailableOfType('classifier', 'typesafe')
const jev = available.find(m => m.id === 'jev-latest')
if (!jev) return { error: 'TypeSafe Jev unavailable' }
const r = await models.classify(jev, {
  state: { report: 'Expected the draft to persist. Reopening shows a blank form.' },
  questions: {
    observed: { type: 'bool', instructions: 'Does the report describe an observed failure?',
      criteria: { true: 'Reports what went wrong', false: 'Only describes desired behavior' } },
    repeats: { type: 'bool', instructions: 'Does the report say the failure recurred?',
      criteria: { true: 'Explicitly happened multiple times', false: 'At most one occurrence reported' } }
  }
})
if (r.stopReason !== 'stop') return { error: r.errorMessage || r.stopReason }
return { answers: r.answers, usage: r.usage }
```

Keep uncertainty and provider errors distinct from negative answers. For `bool` read `.probability`; for `choice` inspect `.probabilities`. Confidence describes concentration. Don't multiply correlated judgments. Before scaling, check positives, plausible negatives and ambiguous cases against independent labels. Count false matches, misses and abstentions separately. Verify consequential decisions against source evidence.
