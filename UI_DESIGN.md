# UI design

- For open-ended UI design, compare different ways someone could complete or understand the same task, not just restylings of one idea. Show the alternatives visually in the project's design language. If the difference is in the interaction, let me try each one.
- When the result of an action is already visible where the user is looking, use that change as confirmation. Ensure a screen reader announces the result without adding a second visible message.
- Group related content with headings and spacing before adding a panel or border. Keep keyboard focus, inputs, and selection recognizable.
- When color identifies a quantity or category, keep its meaning consistent across screens. Make it identifiable without color as well.
- Do not put a contrasting accent stripe on any edge of a message or summary panel.

## Rules for building and reviewing screens

1. Let the screen heading stand alone. Do not add an eyebrow, kicker, tagline, subtitle, introductory sentence, or caption for the heading. Do not split the heading across colors or move rejected copy into a pill, footer, image caption, or CSS pseudo-element. Keep the item descriptions and authored work the screen presents.
2. Do not invent visible identifiers or signals. Keep real record identifiers and statuses when the task calls for them. Do not add your own figure or plate numbers, document codes, section numbers, barcodes, registration crosses, status dots, or verification stamps. A real status does not authorize an extra dot beside it. Show selection or completion through the actual control.
3. Do not narrate the interface. Omit text that restates the screen name, its purpose, the action named on a button, or the default state. Do not add a standing reminder about how data is stored. Keep accessible control names. If a save fails, show the warning while the failure applies and clear it when saving succeeds.
4. Do not repeat a screen title or product name across the masthead, hero, and footer. Mark the current item in its list; its detail view can still name it. Add a total or progress counter only when the product explicitly calls for that number. Show it once per collection per screen state, including below the fold. A progress label that repeats the same total counts as a second instance.

Neither the builder nor the reviewer can waive these rules. A reference image, available data, brand fit, or request for an expressive design does not authorize a prohibited addition. Leave it out unless the user explicitly names the element and screen as an exception. Do not interrupt the task to ask permission for decoration.

## Design native journeys in a browser clone

For a new or changed native screen or interaction, design the journey in a runnable browser clone first. Copy the closest approved browser reference if one exists. Otherwise, build the journey from the current app or the agreed design. Match existing screens one-to-one in appearance and behavior, including the screens the user enters from and returns to. Preserve any changes the user has already approved. Then try the proposed change with realistic data all the way through to its result. If the decision depends on platform behavior, such as the system keyboard or Android Back, try that part on the target device first.

Once the user approves the design, implement the same result with the platform's own controls and layout. Aim for a pixel match under the same conditions. Match the rule behind the pixels: if a row grows with its label, let it grow in both implementations. Don't fix its height to match one screenshot. Check a longer label or larger text as well. If a native constraint prevents a match, show the difference for a decision rather than hiding it with a one-off adjustment.

Keep the approved browser clone as the starting point for the next change. Record the approved version, how to run it, and which journey it covers. Apply later agreed design changes to the working copy; leave frozen comparisons untouched. The clone is a design reference, not a second shipping app.

## Verification

Compare the affected views with the agreed design and each other. When comparing with a browser reference, match the inputs, viewport size, and text scale. Exercise changed interactions with the intended input method, including on return to saved work when relevant. Use screenshots for appearance and a recording or trace when a transition matters. Claim a pixel-perfect match only for states where repeatable image comparisons show no difference.

For Android Compose, a host render is sufficient for app layout. A host test is sufficient for an app-level interaction when it exercises the actual control and observes the visible change. Use a target device for Android system behavior, physical input feel, or device parity. For other interfaces, judge how changed interactions feel; repeat other native journeys on the target device.
