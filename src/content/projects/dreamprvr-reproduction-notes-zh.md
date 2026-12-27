---
title: "DreamPRVR：复现与改进尝试"
subtitle: "部分相关视频检索中的全局 registers、Top-k 重排与 CLIP 图文知识"
description: "围绕 DreamPRVR 的复现与实验性改进，重点分析全局 registers 如何帮助局部视频特征理解整段视频，并记录 Charades-STA 上的 Top-k 重排与 CLIP 引入结果。"
category: "AI & Research"
year: "2026"
lang: "zh"
featured: false
order: 4
tags: 
  - Multimodal Learning
  - Video Retrieval
  - DreamPRVR
  - CLIP
metrics: "Charades SumR 80.03 → 82.66"
github: "https://github.com/Dogs1r/Mutimodal_learning_DREAMPRVR.git"
---

## 项目概览

**Partially Relevant Video Retrieval（PRVR）** 处理这样一种检索场景：查询只描述长视频中的一个局部动作，但返回结果需要是完整视频。DreamPRVR 的关键思路是为每条视频生成少量全局语义记忆，也就是 **registers**，再把它们注入帧和片段特征，让局部匹配拥有整段视频的上下文。

这份项目记录包含三部分内容：

1. 梳理 DreamPRVR 的文本结构学习、视频先验和扩散式 register 精炼流程。
2. 在 Charades-STA 上核验官方 `cha.ckpt`，得到 SumR **80.03**。
3. 尝试 Top-k 重排和冻结 CLIP 图文特征，官方权重下将结果提升到 **82.66**，重新训练权重下从 **78.52** 提升到 **81.77**。

## 方法理解

同一视频的多条描述通过 Query Similarity Preservation 和 Textual Perturbation Sampler 形成结构化文本目标。视频侧使用 PVS 从视频特征估计 register 的初始分布，再用 10 步 DRE 扩散精炼得到全局记忆。最后，Gaussian attention 让局部帧和 clip token 读取这些 registers，完成交互后丢弃 registers，并使用局部位置的最大相似度进行排序。

这种设计缓解了 PRVR 中常见的局部峰值问题：错误片段可能在局部相似度上占优，而真正相关的动作被长视频背景稀释。全局 registers 改变了局部特征的表达，使匹配分数不再只依赖孤立的几秒钟。

## 改进尝试

### Top-k 两阶段排序

第一阶段使用 DreamPRVR 对完整候选库进行粗排，第二阶段只在前 $k$ 个候选中做精细重排。当前实验使用 Top-5，重点验证额外图文知识是否应该集中在真正有竞争力的候选上。$k$ 的系统选择仍需要在 dev split 上比较 Top-1、Top-3、Top-5、Top-10 和 Top-20，并同时记录 Recall、延迟与显存。

### CLIP 图文知识

冻结 CLIP ViT-B/32，提取图像侧特征，并使用 train-only Ridge 映射与 DreamPRVR 分数结合。DreamPRVR 负责视频内部的时间结构和局部定位，CLIP 则补充物体、颜色和简单动作等图文常识。

这一系统升级在两种 backbone 上都带来提升，但仍需要只加 CLIP、只做 Top-k 等更严格的消融，才能分离两个因素的贡献。

## 后续方向

DreamPRVR 目前使用固定数量的 registers。下一步希望根据视频复杂度动态选择槽位，让简单视频使用更少的记忆，复杂视频保留更多相互独立的事件表示。训练时的变长 batch、索引缓存结构和公平评测仍需进一步解决。

详细技术报告见博客文章：[DreamPRVR：部分相关视频检索的复现理解与改进尝试](/blog/dreamprvr-reproduction-notes)。
