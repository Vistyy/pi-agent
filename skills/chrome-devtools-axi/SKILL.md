---
name: chrome-devtools-axi
description: >-
  Use when browser interaction, rendered-page inspection, screenshots, or browser debugging requires Chrome DevTools AXI, or when configuring its sessions.
  Skip plain URL fetching and running existing browser test suites.
---

# Chrome DevTools AXI

Use the installed `chrome-devtools-axi` CLI through the shell.
Read `chrome-devtools-axi --help` and the relevant command's help for current syntax instead of downloading an unpinned replacement with `npx`.
Use ordinary content fetching when a real browser is unnecessary, and preserve existing project browser-test tooling.

## Session ownership

Choose a unique `CHROME_DEVTOOLS_AXI_SESSION` for each independent browser workflow and keep that name consistent across its commands.
For concurrent workflows, use independent browsers and profiles as well as separate named bridges.
Separate bridges attached to the same external browser do not establish browser isolation.

Inspect connection settings before starting a session. `CHROME_DEVTOOLS_AXI_MCP_SERVER_URL` selects a shared service instead of a local browser. For local sessions, distinguish the default isolated launch from `CHROME_DEVTOOLS_AXI_BROWSER_URL`, auto-connect, and `CHROME_DEVTOOLS_AXI_USER_DATA_DIR`.
Do not inherit a shared browser or profile for an isolation check.
Do not globally set `CHROME_DEVTOOLS_AXI_PORT` for concurrent sessions; it overrides their independently derived ports.

## Disposable browsers

Stop each browser the task launched for a disposable check as soon as its last check passes or fails. Set a 30-minute idle timeout at launch as a fallback for interrupted work. Do not apply either policy to shared or attached browsers, or remove their profiles.

Use a fresh name and the default isolated launch for a disposable check. With `url` set to the starting page, run this as a standalone Bash block so `set -e` applies to the checks:

```bash
(
  set -e
  unset CHROME_DEVTOOLS_AXI_{MCP_SERVER_URL,BROWSER_URL,AUTO_CONNECT,USER_DATA_DIR,CHROME_ARGS,PORT,HEADED}
  session=$(uuidgen)
  export CHROME_DEVTOOLS_AXI_SESSION="check-${session:?}"
  readonly CHROME_DEVTOOLS_AXI_SESSION
  printf 'Disposable session: %s\n' "$CHROME_DEVTOOLS_AXI_SESSION"
  export CHROME_DEVTOOLS_AXI_IDLE_TIMEOUT_MS=1800000
  trap 'chrome-devtools-axi stop' EXIT
  chrome-devtools-axi open "$url"
  # Run the remaining checks here.
)
```

For checks spanning shells, use the same isolated settings and keep the exact generated name. In each shell, supply that literal name and timeout on the disposable commands. After the last check, pass or fail, run `chrome-devtools-axi stop` with `CHROME_DEVTOOLS_AXI_SESSION` set to the recorded name before reporting. Never substitute an empty name or `default`.

The idle timer starts once a new bridge connects; it is not a startup deadline. If startup times out or is interrupted before the bridge is ready, `stopped (no-op)` does not confirm cleanup. Retry the named stop directly, without a readiness probe such as `pages` that could start another bridge. If cleanup remains uncertain, report it as unconfirmed.

## Interaction

Use current snapshots to locate elements; refresh references after navigation or a stale-reference error.
If no page is selected, inspect `pages` and select the intended page rather than assuming a failed navigation had no effect.
CLI next-step hints are navigation aids, not authority to perform additional mutations.
