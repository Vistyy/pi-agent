---
name: windows-cua
description: Use Cua for Windows GUI work on syzomhq. Use this when testing a Windows app or installer in Windows Sandbox, restoring or launching the guest driver, or deciding whether a desktop action belongs on the guest or the user's real PC.
---

# Choose the Windows desktop before acting

**Test Windows apps and installers in the guest by default.** Pi's `windows-desktop` MCP server drives the **real PC**. Use it for requested host actions or to start a guest test. Pi has no always-connected `windows-sandbox` MCP server. Keep the existing SSH connection to host Cua; it isn't a general command shell. Prefer background actions and ask before taking focus or replacing the user's clipboard. An inactive window can still obscure their work.

## Run a guest batch from devbox

1. On the Windows host, open `%LOCALAPPDATA%\CuaSandbox\windows-sandbox.wsb`, not the default Windows Sandbox Start menu entry. Pi can launch the profile through the existing host connection; ask before taking focus if a background launch isn't available. Closing Sandbox ends the driver and discards the guest, not the host files. Don't close a running Sandbox to load this profile. If the host files are missing, use [Restore the Sandbox profile](references/restore.md) once, not on every launch.
2. Use the host Cua tool `launch_app` to run a single background PowerShell batch on syzomhq, not one host terminal per click. Check `wsb list --raw` against the guest ID authorized for the test. Don't reuse an old ID or assume the only running guest is yours. Send the guest check with `wsb exec --id <guest-id> --run-as ExistingLogin --command <guest-command> --raw`. This requires an active guest login. If the ID or login is unavailable, stop; don't retry as `System` or on the real desktop.
3. In the guest, check that the user is `WDAGUtilityAccount` and the computer is not `SYZOMHQ`. Verify the mapped driver and guest pipe exist. The test batch supplies its own MCP client: start `C:\CuaTools\cua-driver.exe mcp --socket \\.\pipe\cua-driver` **inside the guest**, initialize over stdio, then inspect or drive guest windows. No new host SSH account, listener, or clipboard transfer is needed.
4. Evaluate the requested outcome in the guest. For example, launch Character Map (`charmap.exe`), find its process in the guest session, then ask guest Cua to list the window for that PID. Return zero only after all assertions pass. Check both the host CLI status and the guest `ExitCode` in its JSON reply. `wsb exec` does not stream guest stdout or screenshots to Pi.

**Verification boundary:** Guest Cua launched Character Map in an already-running Sandbox without opening it on the host. The profile was copied to Windows and checked, but automatic driver startup on a fresh profile launch has not been verified.
