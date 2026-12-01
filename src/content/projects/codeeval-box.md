---
title: "CodeEval-Box"
subtitle: "Sub-second isolated execution harness for autonomous coding agents"
description: "Lightweight container & overlayfs sandbox runner that executes thousands of LLM-generated unit tests safely with structured traceback summarization."
category: "Systems & Tools"
year: "2026"
lang: "en"
featured: true
order: 2
metrics: "500+ Stars · <180ms Cold Start"
tags: ["Rust", "Docker", "LLM Agents", "Linux"]
github: "https://github.com/your-username/codeeval-box"
---

## Motivation

Evaluating reinforcement learning rollouts for coding agents requires running untrusted patches across hundreds of repository snapshots concurrently. Traditional sequential test runners saturate disk I/O and stall GPU training loops.

## Architecture Highlights

- **Copy-on-Write Overlayfs Pools:** Pre-warmed base images allow parallel test containers to spin up in under `180ms`.
- **Deterministic Resource Caps:** Enforces `cgroups v2` limits on CPU quota, memory, PIDs, and network isolation.
- **Structured Failure Traces:** Parses pytest/cargo/jest outputs into compact JSON diffs suitable for direct injection into agent reflection prompts.

```rust
let job = SandboxJob::new("swe-bench/django-14238")
    .with_patch(patch_diff)
    .timeout(Duration::from_secs(30))
    .network(NetworkPolicy::Disabled);

let report = runner.execute(job).await?;
println!("passed={} elapsed={}ms", report.passed, report.elapsed_ms);
```
