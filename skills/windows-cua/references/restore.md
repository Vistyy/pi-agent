# Restore the Sandbox profile

The source of the [Windows Sandbox profile](../windows-sandbox.wsb) is the `pi-agent` checkout at `~/.pi/agent` on devbox. The Windows host keeps a copy and the pinned driver. Nothing has to be copied into each new guest.

## Prepare a copy on devbox

Run this in Bash. It prints a folder ready to transfer; it does not contact the Windows PC.

```bash
(
  set -eu
  stage=$(mktemp -d)
  version=0.70.7
  asset="cua-driver-rs-$version-windows-x86_64-binary.zip"
  cd "$stage"
  curl -fsSL "https://github.com/trycua/cua/releases/download/cua-driver-rs-v$version/$asset" -o driver.zip
  printf '%s  driver.zip\n' f87e5e57ef3e5657e5f7ad34e3195c3bbac7e496cde41bd2d9b63ba836d95956 | sha256sum --check -
  mkdir -p "CuaSandbox/$version"
  python3 -m zipfile -e driver.zip "CuaSandbox/$version"
  cp "$HOME/.pi/agent/skills/windows-cua/windows-sandbox.wsb" CuaSandbox/
  printf '%s/CuaSandbox\n' "$stage"
)
```

## Restore on Windows

1. Confirm Windows Sandbox is enabled and Pi has an authorized way to reach the intended Windows host. If either is missing on a replacement PC, ask the user to enable it or approve access. The profile doesn't enable Windows features, enroll a PC, or carry credentials.
2. Transfer **only the printed folder** through the existing approved file-transfer route into a new temporary directory on Windows. The destination is `%LOCALAPPDATA%\CuaSandbox` for the user who will run Sandbox. If it doesn't exist, move the staged folder there. If it does, compare the profile and version folder against the staged files by relative name and SHA-256. Leave identical files alone; restore missing files. If a file differs or the mapped driver folder contains extras, stop rather than replacing or exposing other files.
3. Launch the host copy of `windows-sandbox.wsb`. It maps the version folder read-only at `C:\CuaTools` and starts `cua-driver.exe serve` at guest sign-in. Follow the [guest checks](../SKILL.md#run-a-guest-batch-from-devbox) to verify the driver responds in the newly identified guest. A matching file on the host is not proof the guest driver started.
