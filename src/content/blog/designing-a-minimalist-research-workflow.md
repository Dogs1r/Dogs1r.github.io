---
title: "Designing a Minimalist Research & Engineering Workflow"
description: "How I structure paper reading, reproducible ML experiments, and bilingual technical writing without drowning in complex tooling."
date: 2025-12-12
lang: "en"
tags: ["Workflow", "Research", "Productivity"]
math: false
readingTime: "4 min read"
---

As a CS/AI student juggling coursework, lab research, and internship preparation, it is remarkably easy to spend more time tweaking productivity apps than actually reading papers or shipping experiments.

Over the past year, I simplified my entire workflow down to three plain-text primitives:

## 1. One Folder for Paper Notes

Every paper I read seriously gets a short Markdown summary with four fixed sections:
1. **Core Problem** — What bottleneck or limitation is being addressed?
2. **Key Equation / Mechanism** — Write out the central formulation in LaTeX to verify genuine understanding.
3. **Failure Modes** — Where does the method break, or what assumptions feel brittle?
4. **Takeaway for My Work** — One concrete experiment or ablation worth trying.

## 2. Reproducible Experiment Logs

Every training or evaluation run logs its exact `git rev-parse HEAD`, Hydra config snapshot, and random seed. If a table number cannot be reproduced from a single shell command two months later, it does not belong in a paper draft.

```bash
python scripts/eval_vlm.py \
  --model Qwen/Qwen2.5-VL-7B-Instruct \
  --kv-budget 0.45 \
  --seed 42 \
  --output results/exp_014.json
```

## 3. Write Publicly, Even Short Notes

Publishing clean write-ups — whether in English or Chinese — forces clarity. A well-structured project page or derivation note also acts as a living portfolio during internship interviews: engineers can immediately see how you think, debug, and communicate.
