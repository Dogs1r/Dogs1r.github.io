---
title: "从公式到显存：大语言模型 KV-Cache 与高效推理笔记"
description: "梳理自回归推理中 Prefill 与 Decode 阶段的计算访存特征，推导 KV-Cache 显存占用公式，并结合 GQA 与动态剪枝讨论优化思路。"
date: 2026-09-24
lang: "zh"
tags: ["LLM Inference", "KV-Cache", "Systems", "中文笔记"]
math: true
readingTime: "6 分钟"
---

在部署大语言模型（LLM）或多模态模型（VLM）时，决定单卡吞吐量与延迟上限的往往不是 FLOPs，而是 **显存容量（VRAM）与显存带宽（HBM Bandwidth）**。这篇文章以公式和代码为主线，快速梳理 KV-Cache 的核心原理。

## 1. 为什么需要 KV-Cache？

在自回归解码的第 $t$ 步，模型只需要基于新生成的 token $x_t$ 计算当前注意力输出：

$$
o_t = \operatorname{softmax}\!\left(\frac{q_t K_{1:t}^\top}{\sqrt{d_k}}\right) V_{1:t}
$$

观察上式可以发现：历史 token $1, \dots, t-1$ 对应的键向量 $K_{1:t-1}$ 与值向量 $V_{1:t-1}$ 已经在之前的步数中计算过，且受因果掩码（Causal Mask）约束，它们**不会随未来 token 改变**。将这些历史张量缓存在显存中，即可把单步解码的时间复杂度从 $\mathcal{O}(t^2)$ 降至 $\mathcal{O}(t)$。

## 2. KV-Cache 显存占用精确估算

假设模型有 $L$ 层 Transformer、每个 KV 头维度为 $d_h$、每层有 $H_{\text{kv}}$ 个 KV 头（对于 GQA/MQA，$H_{\text{kv}} \ll H_q$），批大小为 $B$，序列长度为 $S$，精度为 FP16/BF16（每元素 $2$ 字节），则 KV-Cache 的总字节数为：

$$
\text{Memory}_{\text{KV}} = 2 \times B \times S \times L \times H_{\text{kv}} \times d_h \times \text{sizeof}(\text{dtype})
$$

> **经验直觉**：以一个 7B 模型（$L=32, H_{\text{kv}}=8, d_h=128$, BF16）为例，单个 token 的 KV-Cache 占用为 $2 \times 32 \times 8 \times 128 \times 2 = 128\text{ KB}$。当上下文长度达到 $S = 32\text{k}$、并发 $B = 8$ 时，仅 KV-Cache 就需要约 **32 GB** 显存。

## 3. Prefill vs. Decode：Arithmetic Intensity 视角

理解推理优化的关键在于区分两个截然不同的阶段：

| 阶段 | 输入形状 | 瓶颈类型 | 典型优化手段 |
| :--- | :--- | :--- | :--- |
| **Prefill（预填充）** | $[B, S, D]$ | Compute-Bound（算力受限） | FlashAttention、Chunked Prefill |
| **Decode（逐词解码）** | $[B, 1, D]$ | Memory-Bound（带宽受限） | GQA、FP8/INT4 KV 量化、PagedAttention、Speculative Decoding |

## 4. 极简 KV-Cache 估算脚本

在设计实验或准备 GPU 资源预算时，我常直接用下面这段小脚本做 sanity check：

```python
def estimate_kv_cache_gb(
    batch_size: int,
    seq_len: int,
    num_layers: int,
    num_kv_heads: int,
    head_dim: int,
    bytes_per_elem: int = 2,  # BF16 / FP16
) -> float:
    total_bytes = 2 * batch_size * seq_len * num_layers * num_kv_heads * head_dim * bytes_per_elem
    return total_bytes / (1024 ** 3)

# Example: Qwen-style 7B GQA model, batch=8, 32k context
print(f"KV Cache: {estimate_kv_cache_gb(8, 32768, 32, 8, 128):.2f} GB")
```

## 5. 小结

- **GQA / MLA** 从架构层减少 $H_{\text{kv}}$ 或压缩潜在空间维度，是最直接的降显存方式。
- **PagedAttention** 消除显存碎片，大幅提升高并发 batching 能力。
- 对于长视频或多图输入的多模态模型，结合注意力显著性进行 **Dynamic KV Pruning** 往往能在几乎无损精度的前提下带来 $2\times$ 以上的解码加速。
