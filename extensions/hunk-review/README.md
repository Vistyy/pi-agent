# Hunk review

Connects a Hunk review window to the Pi conversation that opened it, so notes written in Hunk reach the agent while the window is open. The `show-me` skill can open the diff and annotate it when line-by-line discussion is useful.

Install `hunkdiff` and make its `hunk` command available on PATH. The [show-me launcher](../../skills/show-me/open-review.sh) passes `hunk-extension.ts` to that window with `--extension`. Other Hunk windows do not need a global hook.

An interactive author sets `HUNK_PI_INBOX` to a private file per Pi session. Headless sessions do not create an inbox. A Hunk window started with that variable appends your saved notes, edits to saved notes and its exit to the file. Windows started without it are not affected.

`index.ts` watches the file and sends your notes to the agent:

- Notes saved within 2 seconds of each other arrive as one message. Notes saved while the agent is working arrive together when it finishes.
- Edits to saved notes and the agent's own notes do not wake the agent. Edits travel with the next message.
- When Hunk exits, or its process disappears, the conversation records that the review closed. That wakes the agent only if notes are still undelivered.
