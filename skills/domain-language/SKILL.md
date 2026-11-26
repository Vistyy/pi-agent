---
name: domain-language
description: >-
  Use before a design decision depends on the meaning of a project term, when competing meanings would change behavior, or when maintaining a glossary. Ordinary use of settled vocabulary needs no glossary edit.
---

# Clarify project language

Start with the decision the term affects. Look for the definition in the project's glossary or the domain document that owns it. If there is a `GLOSSARY-MAP.md`, follow it to the relevant glossary. Use a settled meaning without asking the user to confirm it.

For example, suppose a workflow can proceed after "review." Does that mean someone has inspected the change, or that someone has approved it? If the project distinguishes inspection from sign-off, use those terms. Do not treat a comment as approval.

If competing meanings in the request, docs or code would change the outcome, show one case where they differ. Check what the implementation does if the behavior already exists. Ask only for the decision the available evidence doesn't settle.

When a new or revised meaning is explicitly agreed as project terminology, record it then in the existing terminology document. Shorthand for one task is not a project definition. If the code still differs, say so rather than describing it as compliant. If no such document exists, create `GLOSSARY.md` only when there is an agreed project-specific distinction to record. Add a glossary map only if separate parts of the project genuinely own different meanings.

Before editing a glossary, read [Glossary format](references/GLOSSARY-FORMAT.md). Keep definitions there, not workflows, schemas or task history.
