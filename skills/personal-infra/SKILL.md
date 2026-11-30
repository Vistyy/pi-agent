---
name: personal-infra
description: Use for personal tailnet access, Proxmox guests, or managing devbox tools, profiles, and services. Skip project-local dependencies.
---

# Find the owning configuration

- For Tailscale policy, DNS, device identity, or access diagnostics, read `/home/syzom/projects/tailnet/AGENTS.md`.
- For VM lifecycle, host configuration, or persistent tools and services on devbox, read `/home/syzom/projects/home-server/AGENTS.md`. This includes the host's Tailscale daemon and Serve listeners.
- If a service works locally but not from a peer, start with the tailnet checks. Consult the host guide if the listener or daemon is at fault.

If the owning checkout is missing, report its path. Use read-only diagnostics until it is restored; do not reconstruct configuration from memory.
