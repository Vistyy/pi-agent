---
name: hex-annotate
description: >-
  Interpret narrated Hex Annotate screen captures. Use for [hex-annotate …] or
  [scrawl …] feedback, including inside a Lavish poll, for a .hexannotation or
  legacy .scrawl bundle or its summary.md, contact-sheet.png or frames/,
  when asked to look at what someone just recorded or drew, or when inspecting
  capture marks and motion with `hex annotate`.
license: MIT
---

# Read a narrated screen capture

## Start with what arrived

- **Lavish feedback:** Open the contact sheet using the local path in the poll's `attachments`. The PNG may have a hash for a filename. Read it alongside the numbered narration in the prompt. A Windows path in the copied Hex header identifies the original capture; it isn't a file you need to fetch.
- **Bundle path:** Open `summary.md` and `contact-sheet.png` in the supplied directory. If there is no sheet, open the relevant images in `frames/`. For a closer look at moment #3, use `frames/frame-03.png`. If a quote cuts off mid-thought, check the transcript in `annotation.json` (or `scrawl.json` in an older bundle).

**A narrated contact sheet is sufficient.** Proceed even when the generated summary says to open both the sheet and `frames/`. Don't pause to ask whether the sheet is enough or request the original files. Use individual frames when they are already available and would clarify a detail. Neither delivery path requires Hex to be installed.

## Match the words to the marks

The sheet runs left to right, then top to bottom. Match each numbered panel to the same `#N (time)` in the narration. Red ink points to what the speaker means by "this"; a click ripple shows an interaction. Read the label and the surrounding screen before interpreting the request. A mark identifies the target; the words tell you whether the speaker likes it, wants it changed, or is asking a question.

For example, "this button" can mean **Add** on a card in one panel and the entry to the picker in the next. Use the panel number and timestamp, such as `#3 (0:49)`, when the distinction matters. If a detail is unreadable, say what remains uncertain and continue with the clear feedback.

## Inspect motion or overlapping marks when needed

With a local bundle and Hex capture tools available, use `hex annotate inspect "$bundle" --marks` to identify a mark. Use `hex annotate zoom "$bundle" --at 0:21` for motion between keyframes, or `hex annotate frames "$bundle" --from 0:20 --to 0:22 --fps 4` for individual stills. Open the resulting images. These extractions write under the bundle's `zoom/` directory and need the recording for moments between saved frames.

If the CLI, its Labs feature, or the recording is unavailable, use the delivered images. Leave the source capture unchanged.
