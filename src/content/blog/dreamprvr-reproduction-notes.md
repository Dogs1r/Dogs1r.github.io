---
title: "DreamPRVR：部分相关视频检索的复现理解与改进尝试"
description: "从 PRVR 的局部匹配难题出发，梳理 DreamPRVR 的文本结构学习、视频先验扩散与全局 register 机制，并记录 Charades-STA 复现核验、Top-k 重排和 CLIP 图文知识引入尝试。"
date: 2026-12-27
lang: "zh"
tags: 
  - Multimodal Learning
  - Video Retrieval
  - Diffusion Models
  - CLIP
draft: false
pinned: false
math: true
readingTime: "12 分钟"
repo: "https://github.com/Dogs1r/Mutimodal_learning_DREAMPRVR.git"
attachments: []
---

长视频检索里，一个查询往往只对应视频中的几秒钟。比如查询是“厨师把煎饼抛到空中”，正确视频可能是一段十五分钟的 vlog，真正相关的动作只出现在 7:45 到 7:49。把视频整体压成一个向量，局部动作容易被背景淹没；只在所有片段里取一个最高相似度，又可能被“划船”这样的错误局部峰值吸引。

这正是 **Partially Relevant Video Retrieval（PRVR）** 的问题：给定一条只描述视频局部内容的文本，返回对应的完整视频 ID。它和普通的 text-to-video retrieval 不同，后者默认整条视频都与查询匹配；它也和 video corpus moment retrieval 不同，后者需要额外标注动作的起止时间。PRVR 使用视频—文本配对监督，却不要求动作边界，因此更接近真实的视频搜索场景。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/prvr-spurious-peak.svg" alt="PRVR 中错误局部峰值与真实相关片段" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 1：只依赖局部相似度时，错误的 boating 片段可能超过真正相关的 accordion 片段。</figcaption>
</figure>

这篇笔记是对 **DreamPRVR** 的第一次整理和复现记录。前半部分梳理论文与代码中的关键机制，后半部分记录围绕原模型进行的实验性改进。这里暂时不把这些尝试命名成一个新的正式方法，而是把它们作为 DreamPRVR 的延伸探索。

## 1. Why global context?

前文提到，DreamPRVR 用 global context 改变局部特征的表达方式。问题在于，PRVR 为什么需要这层上下文，而不是继续扩大局部片段的相似度？

第一类方法把视频切得更细，或者建立多尺度 clip，希望提高局部命中概率。但模型仍然可能只盯着一个最相似的片段，局部特征之间缺少整段视频的语义联系。第二类方法在训练阶段加入全局约束，让模型学习视频级结构，可是这些全局规则在测试时通常不会继续参与匹配。第三类方法借助 CLIP 等外部教师做蒸馏，能够补充图文知识，但图像级教师对时间关系的表达有限。

DreamPRVR 试图补上共同缺口。它不再只依赖某个局部片段，而是为每条视频生成少量显式的全局记忆向量，称为 **registers**。这些 registers 会在训练和推理时注入局部特征，帮助每个时间位置理解“自己属于怎样的一段视频”。局部片段最终仍然负责匹配查询，global context 则负责改变局部特征的表达方式。

## 2. DreamPRVR 的整体结构

可以把 DreamPRVR 看成三个阶段。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/dreamprvr-architecture.svg" alt="DreamPRVR 整体架构" class="w-full max-w-4xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 2：DreamPRVR 的整体流程，文本侧提供结构化目标，视频侧生成全局 registers，再注入局部视频分支。</figcaption>
</figure>

1. 先从同一视频的多条描述中学习一个比较平滑、同时保留差异的文本语义空间。
2. 再根据视频本身生成一组 registers，并通过短程扩散把它们精炼成稳定的全局语义向量。
3. 最后把 registers 注入帧分支和片段分支，计算局部匹配分数。registers 在这里是辅助记忆，完成注意力交互后会被丢弃，不直接作为最终的检索对象。

论文里有一个很形象的说法是 **Imagine Before Concentration**。模型先“想象”这条视频可能包含哪些全局语义，再让局部视觉特征集中到查询相关的位置。

### 2.1 文本结构学习：先教模型如何“做梦”

同一条视频通常对应多条描述。它们共享视频背景，却描述不同动作。例如同一段做饭视频里，可能分别出现“打开冰箱”“切蔬菜”和“把牛奶倒进杯子”。如果直接把这些描述平均成一个目标，动作差异会被抹平；如果只把每句话独立看待，又无法得到视频级的共同语义。

DreamPRVR 使用两部分机制来处理这个问题。

**Query Similarity Preservation（QSP）** 约束描述之间的相似关系，让同一视频的描述在结构上保持合理的相对距离。**Textual Perturbation Sampler（TPS）** 则围绕同一视频描述均值构造带扰动的潜在目标。它不是简单制造随机噪声，而是把语言表述的不确定性变成一个有范围的目标区域。

这样得到的文本潜变量既有共同的“视频身份”，也不会强迫“打开冰箱”和“切蔬菜”变成同一句话。下面的 t-SNE 对比也说明，去掉完整的文本结构学习后，同视频描述的聚类会变得松散，Charades 上的 SumR 下降约 3.1。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/text-structure-tsne.svg" alt="DreamPRVR 文本结构学习的 t-SNE 对比" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 1：加入 QSP 与 TPS 后，同一视频的多条描述形成更清晰的语义簇。</figcaption>
</figure>

### 2.2 先有 registers，再等查询到来

视频分支先对 I3D 特征做轻量 Transformer 编码，得到一串视觉表示。随后，视频条件通过 **PVS（Probabilistic Variational Sampler）** 估计 registers 的初始分布

$$
 r_T \sim \mathcal{N}(\mu_v,\sigma_v^2 I).
$$

这里的关键点是，registers 的起点来自视频自身，而不是来自当前查询。相同视频的 registers 可以提前计算并缓存，因此查询到来时不需要为每条查询重新“想象”一次视频。

接着，模型使用 **DRE（Diffusion Register Evolution）** 做一个很短的反向扩散过程。论文和代码中使用 10 个扩散时间步，由两层 MLP 逐步预测噪声并把 registers 从 $r_T$ 精炼到 $r_0$。在 Charades 上，4 个 registers 是一个配置，ActivityNet 和 TVR 则使用更多 registers。它们可以理解为几枚纯视频侧的全局语义槽位，里面不写入某一条查询的文字。

这个设计有三个实际作用。

- 直接平均池化会把多个动作混在一起，去掉 DRE 后 SumR 下降约 1.9。
- 随机初始化缺少视频条件，去掉 PVS 后下降约 2.4。
- 扩散步数太少时精炼不充分，太多又会增加推理成本并可能过拟合。10 步是论文选择的折中点。

因此，DreamPRVR 的“diffusion”并不是为了生成视频或图像，而是为了从视频先验出发，生成更适合检索的全局语义记忆。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/register-diffusion.svg" alt="DreamPRVR registers 的扩散精炼过程" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 3：registers 从随机性更强的初始状态逐步精炼到更紧凑的语义表示。</figcaption>
</figure>

### 2.3 Concentrate & score

registers 生成后，会被注入两个视频分支。

一个分支处理较稀疏的 clip 特征，另一个分支处理更密集的帧特征。模型使用多尺度 Gaussian attention，让一个时间位置主要读取邻近区域，同时也能读取 registers 提供的整段视频上下文。可以把它理解成“局部窗口 + 全局摘要”的组合。

这里有一个很重要的非对称性。视频 token 可以读取 `[video features + registers]`，registers 本身不会再被反向当作普通视频位置参与匹配。交互完成后，registers 被丢弃，最终分数仍由帧和 clip 的局部表示计算。这种设计避免了全局向量直接形成一个过强的捷径，也保留了 PRVR 需要的局部命中能力。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/register-attention.svg" alt="DreamPRVR register attention 与非对称 mask" class="w-full max-w-2xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 4：视频 token 可以读取 registers，而 registers 不作为普通视频位置回流到最终匹配。</figcaption>
</figure>

查询文本和视频表示被对齐到 384 维空间，训练中同时使用 triplet / InfoNCE 类检索目标以及前面的文本结构、视频先验和扩散去噪损失。推理时，对每个候选视频分别取 clip 分支和 frame 分支的最大余弦相似度，再做加权融合。Charades 和 ActivityNet 使用

$$
S(Q,V)=0.6S_{clip}(Q,V)+0.4S_{frame}(Q,V),
$$

TVR 使用更均衡的 $0.5/0.5$。最后按分数排序，报告 R@1、R@5、R@10、R@100 和它们的和 SumR。

这个打分方式解释了 registers 的作用。最终仍然是一个局部位置获得最高分，但这个位置的特征已经看过全局记忆，所以“错误的局部峰值”更容易被压低，真正相关的局部动作更容易保留下来。论文展示的例子里，错误的 boating 峰值从 0.657 降到 0.382，而 accordion 的正确峰值从 0.572 升到 0.685。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/peak-correction.svg" alt="DreamPRVR 对错误局部峰值的抑制" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 5：全局 registers 参与局部表示后，错误的 boating 峰值被压低，accordion 的正确峰值被抬高。</figcaption>
</figure>

## 3. Charades-STA 复现核验

在 Charades-STA test 划分上使用作者的 `cha.ckpt` 做了独立核验。测试集包含 3,720 条查询，结果的 SumR 为 **80.03**，与论文表格中的 80.0 基本一致。按四个召回率拆开看，结果也落在论文报告的范围内。这说明公开权重、数据划分和评测入口能够复现论文的主要结论。

在重新训练的版本上，SumR 是 **78.52**，比直接加载官方权重低 1.51 左右。这个差距不算大，但足以说明 PVS 和 TPS 这类随机过程会受到单次随机种子影响，GPU 和训练时长的差异也可能改变最终结果。因此，后面的改进实验将“官方权重”和“重新训练权重”分开比较，避免把两种差异混成一个结论。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/paper-results.svg" alt="DreamPRVR 在三个数据集上的 SumR 结果" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 6：论文在 Charades-STA、ActivityNet 和 TVR 上的 SumR 对比。</figcaption>
</figure>

DreamPRVR 的 registers 确实带来稳定收益。PPT 中的对照显示，去掉 registers 后 SumR 下降约 3.2。模型本身只有约 36.14M 参数，registers 在查询阶段可以复用缓存，在线开销接近于零。这个结果最值得保留的不是某个具体数字，而是一个工程思路：先把候选视频压缩成可复用的全局记忆，再让不同查询去读取它。

## 4. First attempt: Top-k

DreamPRVR 的完整排序要对所有候选视频计算局部相似度。这个流程简单可靠，但也有一个明显特点：它把所有计算预算平均分给了容易区分的候选和困难候选。

一种直接的改进是把检索拆成两阶段。第一阶段仍然使用 DreamPRVR 的视频特征和分数，对全部候选视频做一次快速排序。第二阶段只在前 $k$ 个候选中做更精细的重排。这里的 $k$ 不是越大越好。$k$ 太小，第一阶段的漏检无法挽回；$k$ 太大，第二阶段的额外模型和特征计算又会接近全库重算。

当前实验使用 Top-5 作为一个较保守的折中。这个选择的目的不是声称 5 是普适最优值，而是先验证“粗排后精排”是否能把额外知识集中在真正有竞争力的候选上。后续如果要把这部分写成更完整的实验，需要在 dev split 上系统比较 Top-1、Top-3、Top-5、Top-10 和 Top-20，并同时记录 Recall、延迟和显存占用。

## 5. Add CLIP?

DreamPRVR 的文本侧主要使用 RoBERTa 表示，视觉侧则使用 I3D 特征。它擅长建模视频内部的时间和局部结构，但对一些常识性的图文关系仍然可以借助大规模预训练模型补充。

具体实现冻结一个 CLIP ViT-B/32，不改 DreamPRVR 的主干参数，额外提取候选视频的图像侧 CLIP 特征，并把查询和视频的 CLIP 表示映射到可比较的空间。当前实现使用了四个 train-only 的 Ridge 映射，把 CLIP 特征与 DreamPRVR 的排序结果结合起来。这样做有两个好处。

第一，CLIP 可以提供更强的图文常识，例如物体类别、颜色和简单动作语义。第二，DreamPRVR 仍然负责视频的时间结构和局部定位，CLIP 只作为补充信号，不需要替代原来的 registers 和 Gaussian attention。

实验结果说明，这个补充是有效的，但需要区分实验协议。重新训练的 DreamPRVR 从 **78.52** 提升到 **81.77**，增加 **3.25**；直接使用官方 `cha.ckpt` 时，从 **80.03** 提升到 **82.66**，增加 **2.63**。在较弱的重新训练 backbone 上，第二阶段 Top-k 重排带来了额外收益；在官方权重上，第一阶段已经取得主要提升，继续重排后的结果约为 82.53，说明 CLIP 的收益并不只来自把候选重新排序一次。

<figure class="my-8 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/clip-ablation-results.svg" alt="CLIP 两阶段改进结果" class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm" />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">图 7：在重新训练权重和官方权重上，CLIP 特征与 Top-k 重排带来的结果变化。</figcaption>
</figure>

这组结果更适合被表述为“引入外部图文知识能够提升当前任务表现”，而不是“CLIP 一定优于 DreamPRVR”。因为这里确实增加了额外特征和映射模块，属于系统升级，不能把提升全部归因于 DreamPRVR 主干本身。后续还需要更严格的消融，例如只加 CLIP、不做 Top-k 重排，或者只做 Top-k 重排、不加 CLIP，才能分离两个因素的贡献。

## 6. 未来方向：可变槽位

DreamPRVR 使用固定数量的 registers。固定槽数有明显优点，训练和推理都容易实现，缓存结构也很规整。但不同视频的语义复杂度差异很大：一段只有一个动作的短视频，可能不需要和多场景长视频一样多的全局槽位。

后续可以尝试一种变化的选取机制，让模型根据视频内容决定需要多少个 registers。一个直观的方向是先预测一组候选 temporal windows，再通过置信度或覆盖率选择槽位。简单视频只保留少量高质量槽位，复杂视频则保留更多槽位，并让每个槽位覆盖相对独立的事件。另一个方向是让槽位之间加入冗余惩罚，避免多个 registers 反复编码同一段背景。

这条路还有几个需要解决的问题。

- 训练时如何处理每条视频槽位数量不同的 batch。
- 如何让槽位选择和检索目标共同优化，而不是只根据视觉变化率做启发式截断。
- 推理时如何保证视频索引结构稳定，避免每次更新槽位数量都需要重新组织缓存。
- 如何公平比较固定槽数和变化槽数，既看 SumR，也看索引大小、延迟和显存。

目前这些问题还没有解决，所以这里只把它作为下一阶段思路。等真正完成可变槽位的训练和评测后，再考虑写成第二版文章。

### 参考资料

- DreamPRVR 项目说明与复现记录：`DreamPRVR-原理与结果.md`
- DreamPRVR 论文与官方实现：<https://arxiv.org/html/2604.03653v1>
- 官方代码：<https://github.com/lijun2005/CVPR26-DreamPRVR>

<figure class="my-10 flex flex-col items-center">
  <img src="/images/blog/dreamprvr-reproduction-notes/to-be-continued.jpg" alt="To Be Continued" class="w-full max-w-md rounded-xl border border-[var(--border)] shadow-sm" />
</figure>
