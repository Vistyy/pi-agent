---
name: prototype
description: >-
  Use when asked for a prototype or when making a working version of part of the product would help the user discover what they want, compare designs, or settle a technical question. Do not wait for a request by name.
  Exercise the prototype, compare alternatives when helpful, and recommend a direction.
  Not for visual explanation alone, pixel-parity verification, or shipping production implementation.
  Use Lavish for rendered HTML experiments.
---

# Prototype

Build enough of the proposed experience for someone to try the actual task. The implementation is disposable. Recommend a direction from what you observed; the user decides what is worth building.

Put the effort into the part the user needs to judge. Leave out production wiring that would not change what they experience. When several designs are plausible, build materially different options up front so the user can try the same task in each before choosing. Pick the range to reveal real trade-offs, not to meet a quota. One prototype is enough for a single feasibility question.

1. Identify what someone should be able to try and what you hope to learn. Start with their task, their inputs, and the surface where they would do it. A realistic first version can reveal the alternatives; you do not need to invent a choice up front. Simulate dependencies that are beside the point, not the part they need to judge.
2. Look at the existing product first. Gather visual references if they help explore an open design question. Ask the user to choose a direction only if you cannot build a useful first version without that choice.
3. Build throwaway in an isolated scratch dir, separate from production source. For a visual decision, read [HTML review](#html-review) before writing the artifact, then use vanilla HTML/CSS/JS or the lightest stack that renders the idea, with the product's visual language and local assets where practical. For a behavioral or timing decision, use the smallest runnable script that exercises the question. Avoid production scaffolding unless the experiment actually requires it.
4. When comparing alternatives, make materially different candidates comparable under the same inputs and conditions. For visual variants, use one switcher (buttons or a keypress), each variant labeled. For scripts, use a common runner or named modes with labeled outputs. Sketches alone do not satisfy a request for a runnable prototype.
5. Verify on the matching surface. For a visual decision, render what you built, exercise the relevant interaction through the product's supported controls, and capture screenshots of the relevant states. A served URL alone is not evidence that the interaction works. For a behavioral or timing decision, run the experiment and observe the thing you are deciding by logging the timing, printing the output, or watching the render. Record the command, inputs, and actual observations. If rendering or execution is blocked, report the missing evidence rather than claiming the experiment ran.
6. Report what you learned, what the prototype could not establish, and the next step you recommend. For a design comparison, say what each option made easier or harder on the same task. The output is the decision plus the throwaway artifact, not shippable code. Carry the chosen direction and observations into the implementation or architecture work for the real build.

**Reply:** say what the user can try, what you observed, what was simulated, and which decision is still theirs. Include the scratch path and the screenshots or measured output that support your recommendation. Say plainly that the prototype is throwaway.

## HTML review

- Before writing HTML, read the installed `lavish-axi --help` and each relevant `lavish-axi playbook <id>`. Keep local assets beside the HTML and use relative paths.
- Serve the artifact with `lavish-axi <html-file> --no-open`. Use its returned URL, including the configured remote-host rewrite, rather than an agent-local localhost URL or local browser-open command. Check that it serves the actual artifact. If a reachable private link is unavailable, provide the path and report blocked browser delivery.
- Do not use `lavish-axi share`, which publishes to a third-party service, or add a server/connector just to present a self-contained HTML experiment.
- Follow Lavish's current feedback lifecycle. Keep `lavish-axi poll <html-file>` attached through the foreground or a supported completion-aware facility; do not claim monitoring without a live feedback path. Read feedback completely and resume a timed-out poll when appropriate. Do not reopen a user-ended review uninvited. End the review only when complete or requested.
