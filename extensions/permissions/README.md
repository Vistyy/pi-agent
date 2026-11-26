# Permissions

Checks every tool call before it runs, including calls made from codemode scripts. Most calls run without a prompt. These command-pattern checks are an extra guard, not a sandbox or a substitute for the confirmation rules in `AGENTS.md`.

- **Blocked:** formatting disks, `dd` to `/dev/`, and recursive `rm`, `chmod` or `chown` on the home folder, the working folder, a folder containing either, or a top-level home folder such as `~/projects`.
- **Asks you:** force-pushes, `gh pr comment|review|merge`, `gh issue`, `gh repo` and `gh release` writes, GitHub API writes and GraphQL mutations, `terraform apply|destroy`, `kubectl` changes, Azure CLI write commands, `az rest` writes and Atlassian write tools.
- **Allowed without asking:** `az rest` reads, POSTs to `/query` endpoints, and other ordinary reads. Using `sudo` does not itself trigger a prompt or a block. Pipeline approvals and stage reruns require confirmation.

The prompt shows the rule reason and proposed command. Optional generated explanations send the full call to the model selected in `permissions.model`; these are not enabled in the personal setup. You can answer Yes, No, or "No, and tell the agent…", which opens a one-line box. That text goes back to the agent with the refusal. The prompt waits until you answer and marks the Herdr pane as blocked meanwhile. Without a UI, such as in `pi -p`, calls that need approval are refused.

Run `node --test rules.test.ts` after changing `rules.ts`.
