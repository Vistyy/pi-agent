---
name: android-cli
description: Use for choosing how to verify an Android UI change, Android CLI setup on devbox, connecting or reconnecting an Android phone over Wi-Fi, inspecting or driving an Android app on a device, or evaluating an Android XML journey. For command syntax alone, use the installed CLI's help.
---

# Android CLI on devbox

Choose the check by what it must show. For Compose layout, render the actual composable at the target size. For an interaction such as a portion stepper, run the project's host-side Compose UI test to touch the control and assert what changes on screen. A static preview cannot prove that interaction. Use an emulator or phone for real keyboard focus and process death. Use a representative physical phone for performance decisions. If a local check is missing, identify that gap before provisioning a device or another host.

Enter the managed shell with `nix develop /home/syzom/projects/home-server/systems#android`. A missing `android` outside that shell is expected. The SDK is read-only. For provisioning, see "Develop Android apps on devbox" in `/home/syzom/projects/home-server/README.md` rather than running a second installer.

For syntax, ask the specific subcommand, for example `android input tap --help`. Bare `android help` expands the top-level commands, not every nested option.

Before inspecting or driving a device, match the authorized device or emulator to its serial. Pass that serial to each device-bound command. A single connected device is not necessarily the intended one. For a physical phone over Wi-Fi, follow [Reconnect a paired phone](references/wireless-debugging.md) before asking for a pairing code.

Use the layout tree to identify controls, not as proof of what is visible. A WebView can draw content the tree omits, and a node can exist off screen. Inspect the actual screenshot for visual assertions. If you use a numbered screenshot to target an element, capture it again after the screen changes.

When handing an exclusively owned test emulator from `android layout` or `android input` to an instrumentation test, finish the CLI operation first. The CLI helper can keep Android's single UI automation connection. Use the handoff in the home-server README: it checks the ADB server and the still-running launcher's boot ID before releasing the helper. Never evict another client's session. Check the test runner's final result: `adb shell am instrument` can exit zero even when it reports `shortMsg=Process crashed.`

Only for an XML journey, read [Evaluate a journey](references/journeys.md). For a project's existing automated test, use its own runner.
