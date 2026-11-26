---
name: recall
description: >-
  Use when resuming work if missing prior context would change the next action. Recover what is missing and continue without a recap. When asked "where did I leave off?", "what have I been working on?" or "catch me up", give a brief and then do any further work requested.
---

# Recover working context

**Continue the work.** Start with the current conversation or handoff and the relevant live state. If they settle the next step, take it without searching old chats. Otherwise name the gap to yourself: for example, the diff shows two approaches, but which did the user approve? If the missing decision may be in this session, check its saved entries first if a transcript exists and is in scope. Otherwise use other in-scope evidence. Recover the decision, check which work remains, and resume. If the evidence leaves a choice that would change the work, ask about that choice instead of guessing.

**Catch the user up.** If the user asks only for status, give the brief without starting implementation. If they also ask you to act, give the brief and continue the requested work. State the scope, then summarize where each in-scope thread stands, what's blocked or uncertain, and the next useful action. Distinguish proposed, agreed, implemented, verified, merged, and shipped. Include prior fixes, reversions or ongoing reports when they change the picture. Cut detail before dropping a requested thread.

## Find only the evidence needed

- Keep to the requested workspace, topic and time window. Use the active workspace by default and the last seven days for "recent." Don't silently narrow an explicit request for all history. To reopen one particular prior chat, use Pi's `/resume` or `--session` rather than rebuilding it from other chats.
- Match each gap to a source. For a decision, find the user's actual words, not the agent's proposal. For current status, check the working tree, PR, ticket or running system as appropriate. A plan isn't proof of execution, and a commit isn't proof of deployment. When a report, incident or reverted fix matters, consult the relevant shared source, using [Why](../why/SKILL.md) for its source guides. A named feature alone does not warrant a sweep.
- Locate transcripts using `PI_SESSION_FILE`, `PI_SESSION_ID` and the configured session directory. Respect agent-directory and session-directory overrides. Check the session header's `cwd` before reading message content. A fork can contain copied messages from a different workspace. For any transcript, including the current one, follow `parentSession` headers to the root before reading messages. Skip the transcript if any ancestor is outside the authorized scope or cannot be verified. Do not read another project's conversation without the user's permission. Skip the current transcript when searching other chats, along with unrelated test, evaluation and subagent sessions.
- Read session JSONL without modifying or resuming it. Filter by message date, not filename or file modification time. Search relevant conversation text and tool-call arguments, not system prompts or skill catalogs. Follow `parentId` and `id` on the relevant branch; a discarded attempt is not a decision. Use original entries and tool results, not just a compaction summary, when it matters what actually ran. Keep raw transcripts on disk.
- Stop once the question is answered. In a brief, cite session and entry IDs for chat findings and the underlying artifact for live or shared facts. Report missing evidence if it limits the answer. Do not expose unrelated or private history.
