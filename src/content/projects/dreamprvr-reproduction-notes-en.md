---
title: "DreamPRVR: Reproduction and Improvement Attempts"
subtitle: "Global registers, Top-k reranking, and CLIP knowledge for partially relevant video retrieval"
description: "A reproduction and experimental extension of DreamPRVR, focusing on how global registers enrich local video matching and how Top-k reranking plus CLIP image-text knowledge affect Charades-STA retrieval."
category: "AI & Research"
year: "2026"
lang: "en"
featured: true
order: 4
tags: 
  - Multimodal Learning
  - Video Retrieval
  - DreamPRVR
  - CLIP
metrics: "Charades SumR 80.03 → 82.66"
github: "https://github.com/Dogs1r/Mutimodal_learning_DREAMPRVR.git"
---

## Overview

**Partially Relevant Video Retrieval (PRVR)** covers a practical setting where a query describes only a short event inside a long video, while the desired output is the full video ID. DreamPRVR addresses this gap with a small set of global semantic memories, called **registers**, and injects them into frame and clip features before local matching.

This project note covers three parts:

1. A walkthrough of DreamPRVR's textual structure learning, video prior, and diffusion-based register refinement.
2. An audit of the official `cha.ckpt` on Charades-STA, reaching **80.03 SumR**.
3. Experimental Top-k reranking and frozen CLIP image-text features, improving the official-weight result to **82.66** and the retrained result from **78.52** to **81.77**.

## How DreamPRVR works

Multiple captions from the same video are organized with Query Similarity Preservation and a Textual Perturbation Sampler. On the video side, PVS estimates an initial register distribution from video features, followed by a 10-step DRE diffusion process that refines the global memory. Gaussian attention then lets local frame and clip tokens read the registers. The registers are discarded after interaction, and retrieval still relies on the maximum local similarity.

This mechanism targets the spurious-local-peak problem in PRVR. A distractor moment can look strong in isolation, while the true event is diluted by the rest of a long video. Global registers change how local features are expressed, so the score is no longer determined by an isolated few seconds.

## Improvement attempts

### Two-stage Top-k ranking

The first stage ranks the full candidate pool with DreamPRVR. The second stage performs a finer reranking only among the top-$k$ candidates. The current experiment uses Top-5 as a conservative test of whether extra multimodal knowledge should be concentrated on the most competitive candidates. A systematic dev-split study should compare Top-1, Top-3, Top-5, Top-10, and Top-20 together with recall, latency, and memory.

### CLIP image-text knowledge

A frozen CLIP ViT-B/32 provides image-side features, and train-only Ridge maps align them with the retrieval pipeline. DreamPRVR keeps responsibility for temporal structure and local localization, while CLIP contributes broad image-text knowledge about objects, colors, and simple actions.

The system-level extension improves both backbones, but stricter ablations are still needed to separate the effect of CLIP from the effect of Top-k reranking.

## Future direction

DreamPRVR currently uses a fixed number of registers. A natural next step is content-dependent slot selection, so simple videos use fewer memories while complex videos retain more event-specific representations. Variable-length batching, stable index caching, and fair efficiency evaluation remain open engineering questions.

See the detailed technical report in the blog post: [DreamPRVR: Reproduction and Improvement Attempts](/blog/dreamprvr-reproduction-notes).
