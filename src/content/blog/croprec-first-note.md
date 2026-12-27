---
title: CropREC（一编）：让视觉 token 花在真正需要看的地方
description: >-
  从实际具身场景中的细节与上下文冲突出发，记录 CropREC 的动机、两阶段评测框架与第一阶段裁剪验证，并讨论面向真机部署的 token
  预算和后续自适应选区方向。
date: 2026-12-27
lang: zh
tags:
  - Vision-Language Models
  - Embodied AI
  - Efficient Inference
  - Referring Expression Comprehension
math: false
pinned: false
draft: false
readingTime: 8 分钟
repo: https://github.com/Dogs1r/CropREC.git
attachments: []
---
在一张杂乱的桌面照片里，机器人收到指令：“拿起碗左边的杯子。”杯子可能只占画面很小一块。把整张图缩小后交给视觉语言模型（VLM），目标细节容易变得模糊。从直观上来考虑，我们把图像收缩的越靠近杯子，后续的夹抓等任务能收到的细节就越丰富；可是如果只把杯子附近裁得很紧，模型又可能看不到“碗”这个参照物，无法判断“左边”到底指什么。

所以，这不是简单地把图像放大/裁剪就能解决的问题。我们真正要回答的是：在视觉 token 有上限时，模型应该把有限的视觉分辨率花在哪里？这就是我和同伴启动 **CropREC** 的出发点。

<figure class="my-7 flex flex-col items-center">
  <img src="/images/blog/croprec-first-note/detail-context-cup.png" alt="碗左边的杯子指代表达示意图，比较紧裁剪和宽裁剪范围" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 max-w-3xl text-xs text-[var(--fg-subtle)] text-center">图 1：指令是“拿起碗左边的杯子”。蓝框表示紧裁剪，能把更多像素留给杯子；黑框表示宽裁剪，保留碗这个空间参照物，但同样的视觉预算会分散到更大区域。</figcaption>
</figure>

## 为什么要研究裁剪

指代表达理解（Referring Expression Comprehension）要求模型根据语言描述，在图像中定位对应物体。对具身任务来说，这个框最终会进入后续的抓取或交互流程。RoboRefIt 这样的杂乱桌面场景里，目标通常很小，旁边还有外观相似的物体。模型既要看清目标的颜色、形状和边界，也要保留足够空间来理解“左边”“旁边”或“抽屉里的”等关系。

全图高分辨率能保留细节，但推理成本随视觉 token 增长。真机部署时，这份成本会和延迟、显存以及系统可持续处理的频率直接相关。每次视觉调用都能无限增加 token 的实验设定，很难直接搬进一个需要连续响应的机器人系统。预算因此不是最后才补上的工程约束，它会决定模型能看到什么，也会改变任务本身的解法。

裁剪提供了一种朴素但有力的分辨率分配方式：先用较低分辨率看全局，再把更多像素分给可能相关的局部区域。它也让我想到在舞肌实习时观察到的一点：对一个具体任务做有针对性的裁剪，往往能带来真实的效果提升。裁剪像 LLM 工作流里一个设计得当的 tool。它给基模补上任务所需的观察条件，改善模型在当前任务上的表现，却不必先对大模型进行大规模训练。工具本身很轻，关键在于它能不能把模型的能力用在正确的位置。

当然，裁剪不是天然有效。裁得太紧，参照物和周边关系会丢失；裁得太宽，有限 token 又被背景稀释。CropREC 关注的核心问题，是怎样在 **Detail** 和 **Context** 之间分配视觉预算。

## 先搭一个能公平比较的框架

为了把裁剪策略本身单独拿出来研究，我们搭建了一个冻结 VLM 的两阶段 coarse-to-fine 框架。当前主干是 Qwen3.5-4B（后续搭建完全部算法流程后会在服务器上尝试更好的模型）推理过程中不更新模型权重。

1. **低分全图粗定位**：模型从完整图像和指代表达中产生候选目标框及可能的参照物。
1. **区域选择**：通过统一的 `BaseRegionSelector` 接口决定局部视野。一期已接入固定倍率、多候选并集、关系启发式和双视野分预算等显式规则。
1. **高密局部细定位**：模型在所选区域上再次预测，再通过确定性仿射变换映射回原图坐标系。

全图粗看负责提出“可能在哪里”，选区器负责决定“接下来仔细看哪里”，局部精看则利用新增分辨率修正定位。各策略共享相同的模型接口、预算口径和评测流程，之后换成学习式策略也可以直接比较。

在处理视觉 token 预算方面，模型输入会按 patch 和 merge 规则预先缩放，并交叉核对 `image_grid_thw` 与输入里的图像占位符，记录真实 token 数。多阶段调用按总量累计，缓存只加速运行，不会把中间视觉输入从账本里消失。评测使用 Acc@0.5、Acc@0.75 和 mIoU，也保留失败解析率等工程指标。当前测试覆盖了预算和坐标变换等契约，在消费级显卡上（我的5080）主模型 BF16 显存峰值约 9.2 GB。

## 裁剪能带来什么，固定规则又差在哪里

我们先用 Oracle 局部裁剪回答一个基础问题：如果局部区域选得足够好，裁剪本身有没有价值？在 500 条评测样本上，512 token 的 Oracle crop 达到 **0.940 Acc@0.5、0.890 Acc@0.75**；作为参照，1280 token 的高分辨率全图是 **0.866、0.852**。这个对照说明，在这批杂乱场景里，局部观察有机会用更少预算得到更好的定位。它也说明裁剪不只是“补像素”，移除无关背景可以减少干扰。

Oracle 使用了真值信息来构造裁剪区域，所以这组数是裁剪潜力的上限证据，不代表可直接部署的策略表现。真实推理时没有真值框，粗定位可能偏移，裁剪尺度也会带来新的错误。

两个案例能说明这种权衡。一张图里，模型把白色电子温度计粗定位成了旁边的鼠标。1.2 倍紧裁剪把真目标切到视野外，3.5 倍扩裁则重新包含温度计，最终 IoU 达到 0.918。另一个黄色胶棒案例中，粗框已经覆盖目标，1.2 倍紧裁获得 0.962 IoU；3.5 倍扩裁引入大量椅面背景后，IoU 降到 0.273。一个需要向外找回目标，一个已经该把分辨率集中到目标上。固定倍率自然很难兼顾两者。

<figure class="my-7 flex flex-col items-center">
  <img src="/images/blog/croprec-first-note/thermometer-crop-case.jpeg" alt="温度计案例中，全图、1.2 倍紧裁和 3.5 倍宽裁的定位结果对比" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 max-w-3xl text-xs text-[var(--fg-subtle)] text-center">图 2：温度计案例。蓝框是第一阶段粗定位，黄色边框标出裁剪窗口，绿色框是数据集真值，红框是第二阶段预测。粗定位落在白色鼠标上时，1.2 倍裁剪没能覆盖温度计（IoU = 0），3.5 倍裁剪保留了纠错所需区域（IoU = 0.918）。</figcaption>
</figure>

<figure class="my-7 flex flex-col items-center">
  <img src="/images/blog/croprec-first-note/glue-stick-crop-case.jpeg" alt="黄色胶棒案例中，全图、1.2 倍紧裁和 3.5 倍宽裁的定位结果对比" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 max-w-3xl text-xs text-[var(--fg-subtle)] text-center">图 3：黄色胶棒案例。蓝框是粗定位，黄色边框是裁剪窗口，绿色框是真值，红框是最终预测。两种裁剪都覆盖了目标，但 1.2 倍紧裁达到 IoU = 0.962；3.5 倍裁剪引入更多椅面背景后，预测漂移到目标下方，IoU 降到 0.273。</figcaption>
</figure>

还需要留意，评测分数有时也会受到数据标注影响。网球案例中，模型预测框落在网球上，而数据集真值框落在旁边的白色记号笔上，因此两种裁剪都被记为 IoU = 0。逐案复核能帮助区分模型定位失败和标注噪声。

<figure class="my-7 flex flex-col items-center">
  <img src="/images/blog/croprec-first-note/tennis-ball-annotation-case.jpeg" alt="网球案例中模型框出网球，而数据集真值框标在旁边记号笔上的对比" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 max-w-3xl text-xs text-[var(--fg-subtle)] text-center">图 4：网球标注复核。蓝框为粗定位，黄色边框为裁剪窗口，红框为模型预测，绿色框为数据集真值。预测指向网球，真值却标在右侧白色记号笔上，所以 IoU 为 0；这类样本需要单独识别，避免把标注错误误读成模型失败。</figcaption>
</figure>

在校准后的 50 条冒烟集上，紧预算从 64 增至 192 token 时，单阶段低分辨率基线 Acc@0.5 为 0.420，同预算全图基线为 0.720；固定 1.8 倍的 `local_only` 两阶段规则也达到 0.720。该结果验证了框架下简单局部裁剪在紧预算下可以追平同预算全图，但样本量有限，不能代替完整评测。早期实验还暴露过原生图像尺寸下的 token 计数和参照物解析问题，我们在 v2 校准中修正了相关口径与解析逻辑。

## 下一步：让策略学会什么时候紧、什么时候宽

目前我们已经搭起完整的实验框架，也用 Oracle 对照和显式裁剪规则验证了裁剪的潜在价值及其在紧预算下的可行性。接下来的重点，是让选区策略根据目标、语言关系和粗定位不确定性作出更合适的决定。

一条路线是参考 **V\*** 一类方法，用轻量的语言引导视觉搜索逐层筛选候选区域，并研究是否需要同时保留高分辨率局部与低分辨率全局视野。另一条路线是参考 **CropVLM** 的设计，训练一个轻量裁剪选择器，让冻结基模在不同裁剪下的下游定位质量成为策略学习的反馈。先比较离散尺度和规则动作，再视结果探索非对称连续框调整，会更容易分清收益来自哪里。

接下来仍要补齐多预算基线，在严格互斥的训练、验证和评测划分上完成策略训练与消融，并统一报告准确率、真实 token 数、额外模块开销和延迟。最重要的是保留“方法选择没有偷看答案”的边界，也让每个阶段的结果都能复现。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/croprec-first-note/to-be-continued-meme-picture-4.jpg" alt="To Be Continued meme" width="800" height="418" class="w-full max-w-md rounded-lg border border-[var(--border)] shadow-sm" />
</figure>
