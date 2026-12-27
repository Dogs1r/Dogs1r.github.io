---
title: "CropREC：细节与上下文之间的视觉预算分配"
subtitle: "面向指代表达理解的冻结 VLM 两阶段裁剪框架"
description: "在冻结 VLM 和严格视觉 token 预算下，研究如何利用全图粗定位选择高分辨率局部视野，在目标细节与空间上下文之间取得平衡。"
category: "AI & Research"
year: "2026"
lang: "zh"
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

## 项目概览

CropREC 研究具身指代表达理解中的一个实际问题：在视觉 token 预算有限时，怎样同时保留目标细节和判断空间关系所需的上下文？项目使用冻结的 Qwen3.5-4B，搭建统一的两阶段全图粗定位、局部选区与高分辨率细定位框架。

## 当前工作

- 完成可插拔区域选择器接口、真实视觉 token 审计、统一预算记账、坐标逆变换与断点续跑流程。
- 在 500 条评测样本上用 Oracle crop 验证局部裁剪的潜力。512 token 达到 0.940 Acc@0.5 和 0.890 Acc@0.75，高于 1280 token 全图基线的 0.866 和 0.852。Oracle 结果使用真值构造区域，代表潜力上限。
- 在 50 条校准冒烟集上，固定 1.8 倍局部裁剪于 192-token 紧预算达到 0.720 Acc@0.5，与同预算全图基线持平。

## 后续方向

下一阶段计划补齐多预算基线，并参考 V\* 的轻量视觉搜索与 CropVLM 的学习式选择器，探索自适应裁剪策略。所有方法将在统一 token、延迟和准确率口径下比较。

项目笔记：[CropREC（一编）：让视觉 token 花在真正需要看的地方](/blog/croprec-first-note)。
