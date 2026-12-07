---
name: windows-pc
description: >-
  Use when a request needs the user's Windows PC: inspect processes or settings, run a host command, or interact with a native app. Also use to test a Windows app or installer in Windows Sandbox or to set up its guest driver.
---

# Choose the Windows target before acting

For command output from the real PC, use noninteractive SSH from devbox instead of launching a terminal through Cua. Replace `whoami` with the requested command:

```sh
ssh -nT -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=5 -i ~/.ssh/syzomhq_piops piops@100.73.220.68 whoami
```

This runs as `syzomhq\piops`, a standard account with its own profile. Its `HKCU` is not the desktop user's registry, and some process details may be inaccessible. If the task requires that user's session or elevation, don't silently switch accounts or pop up a window.

For GUI actions on the real PC, use the `windows-desktop` Cua connection. Its separate SSH login serves the driver, not a shell. Target the app in the background. Ask before taking focus, putting even an inactive window over the user's work, or replacing the clipboard.

Test Windows apps and installers in the guest by default. There is no always-connected `windows-sandbox` MCP server.

## Run a guest batch from devbox

1. On the Windows host, open `%LOCALAPPDATA%\CuaSandbox\windows-sandbox.wsb`, not the default Windows Sandbox Start menu entry. Pi can launch the profile through the existing host connection; ask before taking focus if a background launch isn't available. Closing Sandbox ends the driver and discards the guest, not the host files. Don't close a running Sandbox to load this profile. If the host files are missing, use [Restore the Sandbox profile](references/restore.md) once, not on every launch.
2. Use the host Cua tool `launch_app` to run a single background PowerShell batch on syzomhq, not one host terminal per click. Check `wsb list --raw` against the guest ID authorized for the test. Don't reuse an old ID or assume the only running guest is yours. Send the guest check with `wsb exec --id <guest-id> --run-as ExistingLogin --command <guest-command> --raw`. This requires an active guest login. If the ID or login is unavailable, stop; don't retry as `System` or on the real desktop.
3. In the guest, check that the user is `WDAGUtilityAccount` and the computer is not `SYZOMHQ`. Verify the mapped driver and guest pipe exist. The test batch supplies its own MCP client: start `C:\CuaTools\cua-driver.exe mcp --socket \\.\pipe\cua-driver` **inside the guest**, initialize over stdio, then inspect or drive guest windows. No new host SSH account, listener, or clipboard transfer is needed.
4. Evaluate the requested outcome in the guest. For example, launch Character Map (`charmap.exe`), find its process in the guest session, then ask guest Cua to list the window for that PID. Return zero only after all assertions pass. Check both the host CLI status and the guest `ExitCode` in its JSON reply. `wsb exec` does not stream guest stdout or screenshots to Pi.

**Verification boundary:** Guest Cua launched Character Map in an already-running Sandbox without opening it on the host. The profile was copied to Windows and checked, but automatic driver startup on a fresh profile launch has not been verified.
