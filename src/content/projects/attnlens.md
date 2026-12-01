---
title: "AttnLens"
subtitle: "Interactive attention-head & token saliency inspector for Transformers"
description: "Zero-backend browser tool to inspect multi-head attention heatmaps, induction heads, and logit lens trajectories exported from PyTorch."
category: "Open Source"
year: "2025"
lang: "en"
featured: true
order: 3
metrics: "WebGL2 · Zero-Backend"
tags: ["TypeScript", "WebGL", "Interpretability", "PyTorch"]
github: "https://github.com/your-username/attnlens"
demo: "https://example.com"
---

## Why AttnLens?

Mechanistic interpretability scripts often dump static matplotlib plots that make it hard to compare attention heads across layers. **AttnLens** loads compact `.safetensors` or quantized JSON traces directly in the browser and renders interactive layer-by-head heatmaps at 60fps.

## Key Features

1. **Layer × Head Matrix View:** Quickly identify sink heads, induction heads, and retrieval heads.
2. **Logit Lens Overlay:** Inspect top-$k$ predicted vocabulary tokens at every intermediate residual stream layer.
3. **One-line PyTorch Hook:** Drop `attnlens.capture(model, prompt)` into any HuggingFace forward pass.
