---
name: performance
description: >-
  Use when diagnosing or improving runtime performance, including slow test execution, startup, requests, CPU, memory, throughput, and live or supplied profiling captures.
  Establish a measured baseline before optimizing, and verify improvements against the same workload.
  Do not use it for code cleanup without a runtime-performance goal or for evaluating agent instructions, prompts, skills, or workflows.
---

# Performance

Capture a measured baseline on the real workload before proposing or making any optimization — never guess bottlenecks from source reading alone.

Hold workload and environment conditions constant, take enough repeated samples to separate signal from noise (report median and spread), and identify the actual measured bottleneck from timing or profiling output.

Verify every proposed or implemented optimization on the exact same workload and keep all correctness checks passing (report exact pass/fail/skip counts). Restore any temporary instrumentation, do not change supported behavior or duplicate side effects, and honor read-only requests.

Only read the optional references when the request specifically calls for them:
- Sustained iterative optimization against a target metric: [Hillclimb](references/hillclimb.md)
- Live running-process profiling: [Runtime forensics](references/runtime-forensics.md)
- Supplied profiling capture analysis: [Trace forensics](references/trace-forensics.md)

Reply with: measured baseline, measured bottleneck, post-change result and delta (with run count and spread), correctness check results, and any remaining limits.
