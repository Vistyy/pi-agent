# Evaluate an Android XML journey

Treat each `<action>` as a test instruction. Follow the specified order and target. If it says to tap the first result, do not choose a different result that also reaches the next screen.

- For an interaction, perform the named action. Split a compound instruction into its component actions. Fail the step if a target is missing or the app responds unexpectedly, for example with an error after tapping Save. Leave other expectations to explicit checks.
- For a check or verification, observe the current screen without changing it. If the journey asks whether a switch is visible, scrolling it into view invalidates the check. All expectations in the step must hold.
- Stop at the first failed step or if the app exits unexpectedly, crashes, or freezes. Report an invalid instruction as malformed rather than guessing. Leave the remaining steps marked as not run.

Write a Markdown file. List each step in order as passed, failed, or not run. Record the interaction commands, link screenshots for visual checks, and say what you observed at the first failure. Keep diagnosis separate from the test result.

Google's journey specification and report example:
https://github.com/android/skills/blob/main/devtools/android-cli/SKILL.md#running-journey-tests
