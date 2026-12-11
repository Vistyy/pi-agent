---
name: handoff
disable-model-invocation: true
description: >-
  Use when the user asks to hand off, delegate or pass work to a new agent session, or to start a new agent with a brief, inside Herdr.
  Writes a self-contained handoff file, starts a Pi agent in a new Herdr workspace and points it at the file.
  Not for prompting or reading an agent that is already running, or for splitting work inside the current session.
---

# Hand off work to a new session

The handoff file carries the context. The new agent has not seen this conversation, so the file must stand on its own.

## 1. Settle the target

- **Directory:** use the current working directory. Ask the user when the work might belong elsewhere, such as another project or repository, or when you are unsure which directory fits.
- **Layout:** create a new Herdr workspace. Use a tab or pane only when the user asks for one.
- **Agent kind:** Pi, unless the user names another kind.
- **Scope:** ask when the goal, permissions or expected output are unclear. Do not guess on anything that decides what the new agent may change.

Continue when the directory, goal and permissions are settled.

## 2. Write the handoff file

Write it under `docs/tmp/handoffs/<short-topic>.md` in the target directory, unless the project keeps handoffs elsewhere. Include:

- **Goal:** what the user wants and why, in a few sentences, plus the deliverables.
- **Constraints:** read-only or allowed writes, approval rules, and data that must not be printed.
- **What is already known:** findings with their sources (file paths, queries, resource IDs, tickets), so the agent does not repeat the work.
- **Questions to answer** or steps to carry out.
- **Useful context:** project instruction files, skills, tools and access notes the agent will need.
- **Output:** the form of the result, such as a report, a table or a file path.

Finish when someone without this conversation could start the work from the file alone.

## 3. Start the agent

Check that you are inside Herdr (`test "${HERDR_ENV:-}" = 1`). If you are not, say so and stop. Check current syntax with `herdr workspace` and `herdr agent` when in doubt.

```bash
r=$(herdr workspace create --cwd "<target dir>" --label "<short label>" --no-focus)
pane=$(printf '%s' "$r" | python3 -c 'import json,sys; print(json.load(sys.stdin)["result"]["root_pane"]["pane_id"])')
herdr agent start <agent-name> --kind pi --pane "$pane" --timeout 60000
herdr agent prompt <agent-name> "Read <handoff file path> and carry out that work. Follow the constraints in the file and the project instructions."
```

- `<agent-name>` must match `[a-z][a-z0-9_-]{0,31}` and be unique among live agents.
- Prompt without `--wait`. With `--wait`, the call can time out while the agent is already working.
- Keep the prompt short. The file carries the detail.
- Use the new session's configured model unless the user specifies one.

Then confirm the agent started work: `herdr agent get <agent-name>` should report `working`. If it reports `blocked`, read the screen with `herdr agent read <agent-name>` and ask the user before answering it.

## 4. Report

Tell the user the workspace label and ID, the directory, the agent name, the handoff file path and the prompt you sent.
