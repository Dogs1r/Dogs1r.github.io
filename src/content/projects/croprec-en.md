---
title: "CropREC: Allocating Visual Budget Between Detail and Context"
subtitle: "A two-stage cropping framework with a frozen VLM for referring expression comprehension"
description: "CropREC studies how to use low-resolution global grounding to select high-resolution local views under a strict visual-token budget, balancing object detail with spatial context."
category: "AI & Research"
year: "2026"
lang: "en"
featured: true
order: 2
tags:
  - Vision-Language Models
  - Embodied AI
  - Efficient Inference
  - CropREC
metrics: "Oracle crop 0.940 Acc@0.5 / 0.890 Acc@0.75 (500 samples)"
github: "https://github.com/Dogs1r/CropREC.git"
---

## Overview

CropREC studies a practical challenge in embodied referring expression comprehension: how should a model preserve both fine object details and the context needed to resolve spatial relations when visual tokens are limited? The project builds a unified two-stage pipeline with a frozen Qwen3.5-4B for global coarse grounding, region selection, and high-resolution local refinement.

## Current work

- Built a pluggable region-selector interface, visual-token auditing, cumulative budget accounting, inverse coordinate transforms, and resumable inference.
- Evaluated the potential of local crops with an Oracle comparison on 500 samples. A 512-token Oracle crop reaches 0.940 Acc@0.5 and 0.890 Acc@0.75, compared with 0.866 and 0.852 from a 1280-token full-image baseline. The Oracle uses ground-truth boxes to construct regions and represents an upper bound on crop potential.
- On a calibrated 50-sample smoke set, a fixed 1.8x local crop reaches 0.720 Acc@0.5 at a tight 192-token budget, matching the same-budget full-image baseline.

## Next steps

The next phase will complete multi-budget baselines and explore adaptive crop selection, drawing on lightweight visual search in V\* and learned selectors in CropVLM. Methods will be compared with consistent token, latency, and accuracy accounting.

Project note: [CropREC (Part I): Spending Visual Tokens Where They Matter](/blog/croprec-first-note).
