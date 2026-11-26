# Session namer

Names the Pi session and its Herdr tab in the background with the model set in Pi settings, so the agent never spends a tool call on it:

```json
"sessionNamer": { "model": "openai-codex/gpt-6.2-sol", "thinking": "low" }
```

Without a usable model, naming is off and Pi shows a warning once per session.

- After the first run, it names the session with one line and the tab with at most 28 characters, starting with the ticket identifier when the user supplies one.
- Every 5 user messages and after compaction, it asks the model whether the overall goal changed. It renames only when it did.
- `/rename` asks for fresh names now. `/rename <text>` sets both names to the text and stops automatic renaming for the session until the next plain `/rename`.
- After a Herdr restart, it restores the tab name when the tab still has its default number label.

It runs only in the interactive TUI, and skips interactive review sessions marked `code-review.origin`. Neither those reviewers nor headless `pi -p` sessions can rename the shared tab.
