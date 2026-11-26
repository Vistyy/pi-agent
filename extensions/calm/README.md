# Calm

Calm hides tool calls and thinking from the transcript. While the agent works, Pi's working row shows the current step and how long the run has taken:

```text
⠼ Running a command · 12s
⠏ Reading index.ts · 15s
⠼ Thinking · 21s
```

When the run settles, Pi removes the row, so only messages and replies remain. A short dim line separates the progress updates from the final reply.

Toggle Calm for the current session with `/calm` or `ctrl+alt+c`. Calm is on by default. The choice is saved in the session as a `pi-calm-preference` entry and restored on resume. With Calm off, tool calls use their normal renderers, including calls made earlier in the session.

Calm uses only public extension APIs: `registerToolRenderer` draws every tool call as an empty row, `setHiddenThinkingLabel("")` removes the label of hidden thinking blocks, and `setWorkingMessage` sets the status text. Thinking stays hidden only while `hideThinkingBlock` is enabled in Pi's settings.

Tools without their own renderer fall back to the tool name, arguments, and the first 10 lines of text output when Calm is off.
