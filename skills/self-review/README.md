# Maintain the review guides

When changing shared review standards, update both [PR-review](../pull-requests/review.md) and [the self-review guide](reviewer.md). Only "Scope and boundaries", "Finding threshold", and "Return the assessment" may differ. The titles also differ.

Run the read-only, dependency-free check from the repository root with Node.js:

```sh
node skills/self-review/scripts/check.mjs
node --test skills/self-review/scripts/check.test.mjs
```

A successful check reports `PASS: 6 shared sections match.` followed by the allowed differences. The check rejects shared-section drift and missing, duplicate, or undeclared sections. When adding or renaming a section, update the section lists in `check.mjs` too.

This checks guide alignment, not model adherence or review quality.
