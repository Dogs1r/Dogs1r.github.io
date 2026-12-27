---
title: "AdaZ-Sampling：面向高质量文生图的曲率感知自适应 Z 字采样加速"
description: "从 Z-Sampling 的 Guidance Gap 机制与实测去噪轨迹特征出发，设计零额外前向开销的在线曲率、平滑度与引导能量信号，在 SDXL 与 SD3.5-Medium 上实现无训练、自适应算力分配的推理加速。"
date: 2026-12-25
lang: "zh"
tags:
  - Diffusion Models
  - Inference Acceleration (training-free)
  - Generative AI
math: true
pinned: false
draft: false
readingTime: "12 分钟"
repo: "https://github.com/Dogs1r/AdaZ-Sample"
---

“扩散模型中去噪过程和反演过程之间引导（CFG）强度的差距能够捕捉潜在空间中的语义信息，这对图像生成质量以及与生成条件的对齐具有重要影响”，基于此，**Z-Sampling**（ICLR 2025）提出在去噪过程中交替执行“强引导去噪 + 弱引导反演”的 Z 字形自我反思轨迹。这一操作显著提升了语义一致性——但代价是单步神经网络前向次数（NFE）暴涨至原来的 $2.0\times \sim 2.5\times$。虽然后续作者又提出了 **$Z^2$-Sampling**（ACM MM 2026），用隐式代换和相邻步代理缓存把 Z-Sampling 从 $3\times$ 压回了 $1\times$，但是又带来了新的问题：无自适应的办法会导致高曲率步代理误差提高，表现为生成质量又变差了。

在这些现状的基础上，我完成了 **AdaZ-Sampling**（*Adaptive Curvature-Aware Zigzag & Step-Skipping Acceleration*），对 **Z-Sampling** 进行了进一步优化，并在这篇文章中介绍核心思考、数学建模、在线轨迹实测与跨架构实验结果：在 training-free 的前提下，把 Z 字反思应用在关键的“高曲率分叉点”，并在平缓冗余步大胆跳步与剪枝，从而在质量与速度之间推向更优的 Pareto 前沿。

---

## 1. 背景：Z-Sampling 的机理、Guidance Gap 与 NFE 瓶颈

### 1.1 How does Z-step work?

在正式介绍工作之前，先简要地介绍一下前人的工作，方便读者有一个基础的背景。

标准 CFG 采样在每一步 $t \to t-1$ 会沿着当前局部的瞬时梯度单向推进，以此来使图片生成向着语义的方向去发展。一旦在早期高噪声阶段走偏（例如漏画物体或颜色串位），后续很难自行纠正。**Z-Sampling** 将单步更新拆成三步“Z 字往返”：

$$
\tilde{x}_{t-1} = \Phi_{\gamma_1}(x_t) \;\longrightarrow\; \hat{x}_t = \Psi_{\gamma_2}(\tilde{x}_{t-1}) \;\longrightarrow\; x_{t-1} = \Phi_{\gamma_1}(\hat{x}_t)
$$

其中各符号含义如下：
- $x_t$：第 $t$ 步的带噪潜变量；
- $\Phi_{\gamma_1}$：使用**强引导权重** $\gamma_1$（如 SDXL 取 $5.5$，SD3.5 取 $4.5 \sim 5.0$）的前向去噪算子，每步需计算条件与无条件两路预测（**2 NFE**）；
- $\Psi_{\gamma_2}$：使用**弱引导权重** $\gamma_2$（比如原文取 $\gamma_2 = 0$，即纯无条件分支）的反向反演加噪算子（**1 NFE**）；
- $\tilde{x}_{t-1}$：先正常强引导去噪得到的中间状态（等价于 Standard CFG）；
- $\hat{x}_t$：经弱引导反演回退到噪声水平 $t$ 后的“反思新起点”；
- $x_{t-1}$：从新起点 $\hat{x}_t$ 再次强引导去噪得到的最终结果。

如果前向去噪与反向加噪使用相同的引导强度，一去一回几乎会退回原点（如果不是每一次预测的随机性，那就是完全退回原点了）；正是由于 $\gamma_1 > \gamma_2$ 的**非对称性**，反思起点 $\hat{x}_t$ 相对原始 $x_t$ 会产生一个净语义位移——即 **Guidance Gap**：

$$
\hat{x}_t - x_t \approx \Delta\sigma \cdot \Big[ (\gamma_1 - \gamma_2)\, g_t + \Delta v_u \Big]
$$

其中 $\Delta\sigma = \sigma_t - \sigma_{t-1}$ 为当前步噪声变化量，$g_t = v_{\text{cond}, t} - v_{\text{uncond}, t}$ 为 CFG 语义引导方向，$\Delta v_u$ 为相邻步无条件预测的微小差值。借助这个净语义偏移，潜变量得以在较高噪声水平下重新对齐高语义密度流形。

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/z-mechanism.png"
    alt="Z-Sampling Zigzag Mechanism and Guidance Gap"
    class="w-full max-w-2xl rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 1: Z-Sampling 单步三阶段 Z 字反思机制与 Guidance Gap 净语义偏移示意图。
  </figcaption>
</figure>

### 1.2 计算代价对比与 Z²-Sampling 的局限

不难看出，这个方法虽然有效，但每执行一次完整 Z 字反思就需要消耗 $2 + 1 + 2 = 5\text{ NFE}$。

| 采样方法 | 单步开销 | SDXL (30 步) 总 NFE | 相对速度与核心特点 |
| :--- | :---: | :---: | :--- |
| **Standard CFG** | 2 NFE | 60 NFE | $1.0\times$ 基准，无反思纠错机制 |
| **Z-Sampling** (ICLR 2025) | 5 NFE（前 20 步） | **120 NFE** | **$2.0\times$ 开销（极慢）**，全程无差别暴力回退 |
| **$Z^2$-Sampling** (ACM MM 2026) | 2 NFE | 60 NFE | $1.0\times$，用历史引导差做一阶解析外推近似 Z 字，但在高曲率拐点精度受限，且无法快于标准采样 |

一个很自然的问题随之浮现：**真的有必要在每一步都做 5 NFE 的显式 Z 字反思吗？如果把算力从不重要的步数中省下来，能否既快于 Standard CFG，又保留 Z-Sampling 的语义纠偏能力？**

---

## 2. 去噪轨迹的实测观察：为什么可以动态分配算力？

我们在 SDXL-Base-1.0 的 20 条分层提示词（覆盖简单单物体、计数、颜色属性、空间位置、复杂场景、人体结构、文字渲染 7 类）上，逐时间步统计了标准采样轨迹的几何动态，发现两个非常显著的规律：

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/obs-curves.png"
    alt="Real SDXL Curvature and Smoothness Trajectory Observations"
    class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 2: SDXL 实测去噪曲线。左：引导曲率 C_i 呈 U 型分期，复杂提示词前期均值比简单题高 +16.1%；右：速度变化率 S_i 在中段超过 60% 的步数落入约 0.03 的极平直谷底。
  </figcaption>
</figure>

1. **观察 A（前期高曲率分叉）**：引导方向的变化率 $C_i$ 集中在去噪前期（$i = 1 \sim 10$）剧烈震荡，并且**复杂/多物体 Prompt 的前期平均曲率比简单单物体高出 $+16.1\%$**（$0.670$ vs. $0.577$）。构图、主体数量与属性归属都在这一阶段定型，是最需要精确 Z 字纠偏的地方。
2. **观察 B（中段高度线性冗余）**：速度变化率 $S_i$ 在中段（约 $i = 6 \sim 23$，超过 **60%** 的步数）跌入 $\approx 0.03$ 的极平坦谷底，ODE 轨道几乎呈直线推进。在这里每步投入 5 NFE 做 Z 字往返，实质上是巨大的算力浪费。

由此引出 **AdaZ-Sampling** 的核心直觉：**打破固定步数的均匀调度——在关键高曲率处精准回退，在平缓冗余处果断跳步或剪枝。**

---

## 3. 方法设计：零开销在线信号与三模块路由框架

### 3.1 三个在线感知信号

为了在不引入任何额外网络前向计算的前提下感知轨迹状态，我们直接复用每一步采样已经产出的条件预测 $v_{c,i}$、CFG 引导向量 $g_i = v_{c,i} - v_{u,i}$ 以及合成去噪速度 $v_i = v_{u,i} + \gamma_1 g_i$，构造三个无量纲标量信号（$\varepsilon = 10^{-6}$ 用于防除零）：

$$
C_i = \frac{\|g_i - g_{i-1}\|_2}{\|g_i\|_2 + \varepsilon}, \qquad
S_i = \frac{\|v_i - v_{i-1}\|_2}{\|v_i\|_2 + \varepsilon}, \qquad
E_i = \frac{\|g_i\|_2}{\|v_{c,i}\|_2 + \varepsilon}
$$

- **引导曲率 $C_i$（触发 M1 精确 Z 回退）**：度量语义引导方向相对上一步的转折幅度。当 $C_i > \tau_{\text{exact}}$，说明构图/语义正发生急剧分叉，一阶近似误差过大，需要触发精确反演纠错。
- **速度平滑度 $S_i$（触发 M3 跳步外推）**：度量去噪速度场的局部二阶变化。当 $S_i < \tau_{\text{skip}}$，说明当前 ODE 轨道高度平直，可直接通过外环有限差分泰勒外推跨越当前步（**0 NFE**）。
- **相对引导能量 $E_i$（触发 M2 无条件分支剪枝）**：度量 CFG 引导项相对条件预测的强度占比。当后期同时满足低曲率与低能量（$C_i < \tau_{\text{branch\_curv}}$ 且 $E_i < \tau_{\text{branch\_energy}}$），说明语义大局已定，可直接关闭无条件分支（**2 NFE $\to$ 1 NFE**）。

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/signal-mapping.png"
    alt="Mapping of Online Signals C_i, S_i, E_i to Trigger Zones"
    class="w-full max-w-xl rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 3: 在真实 SDXL 轨迹上，三大在线感知信号（C_i, S_i, E_i）与 M1 / M3 / M2 触发区间的对应关系。
  </figcaption>
</figure>

### 3.2 三模块协同调度与工程核心

在单个外层采样循环内，每个时间步根据在线信号动态分流至四条路径之一：

1. **M1 — 曲率门控混合反思（5 NFE / 2 NFE）**：仅在早期反思窗口内、且 $C_i > \tau_{\text{exact}}$ 时触发精确 Z-Sampling（并设上限 `max_exact_reflections`）；其余常规早期步使用经符号与步长校准（$\eta = 0.25$）的 $Z^2$ 一阶时间语义代理（Temporal Semantic Surrogate, 2 NFE）。
2. **M2 — 自适应无条件分支剪枝（2 $\to$ 1 NFE）**：后期进入低曲率/低能量区后，仅前向计算条件分支 $v_c$，并对缓存的历史引导向量 $g_{\text{cache}}$ 施加指数衰减 $\alpha \in (0,1)$ 以防色彩与对比度漂移：
   $$
   v_{\text{eff}} = v_c + (\gamma_1 - 1) \cdot (\alpha \, g_{\text{cache}})
   $$
3. **M3 — 平滑度引导跳步与外推（2 $\to$ 0 NFE）**：在中段平滑区间（避开首尾保护窗口与刚经历 M1 反思的步），复用最近真实步的速度缓存做一阶线性外推直接推进潜变量，限制最大连续跳步数以保证数值稳定。

核心路由逻辑非常紧凑，直接兼容 DDIM（SDXL）与 Rectified Flow（SD3.5）：

```python
# Core AdaZ-Sampling per-step adaptive routing (simplified from src/samplers/adaz_sampling.py)
for i in range(total_steps):
    # 1. M3: Stability-guided step skipping (0 NFE)
    if can_skip_pos and consec_skips < cfg.max_consecutive_skips and (acc_smooth + last_smooth) < cfg.tau_skip:
        v_forecast = forecast_prediction(hist_preds, hist_grids, g_curr, order=cfg.forecast_order)
        x = step_forward(x, v_forecast, g_curr, g_next, mode=schedule.mode)
        consec_skips += 1
        continue

    # 2. M2: Late low-energy unconditional branch pruning (1 NFE)
    if branch_pruned_active:
        v_c = adapter.predict_single(x, t_curr, cond, use_cond=True)
        cached_g = cached_g * cfg.cached_guidance_decay
        v_eff = v_c + (cfg.gamma_1 - 1.0) * cached_g
        x = step_forward(x, v_eff, g_curr, g_next, mode=schedule.mode)
        continue

    # 3. Dual forward (2 NFE) + online zero-cost signals
    v_u, v_c = adapter.predict_dual(x, t_curr, cond)
    g_vec = v_c - v_u
    curv = compute_relative_diff(g_vec, prev_g)
    energy = compute_relative_energy(g_vec, v_c)

    # 4. M1: Curvature-gated exact Zigzag (5 NFE) vs. Z^2 surrogate (2 NFE)
    if in_reflect_win and exact_count < cfg.max_exact_reflections and curv > cfg.tau_exact:
        x = exact_zigzag_step(x, v_u, v_c, t_curr, t_next, g_curr, g_next)
        exact_count += 1
    else:
        v_eff = (v_u + cfg.gamma_1 * g_vec) + compute_tss_correction(g_vec, prev_g, eta=cfg.z2_eta)
        x = step_forward(x, v_eff, g_curr, g_next, mode=schedule.mode)
```

### 3.3 超参数确定方法

超参数 $\tau_{\text{exact}}, \tau_{\text{skip}}, \tau_{\text{branch\_energy}}$ 并非在测试集上反复手工试错得到，而是通过**分位数校准**自动生成：在 20 条校准提示词上运行一次最普通的 `Standard CFG`（无需 VAE 解码，单卡约 1–2 分钟），统计 $C_i, S_i, E_i$ 分布后按统一分位数导出档位：

| 预设档位 | $\tau_{\text{exact}}$（前期 $C_i$） | $\tau_{\text{skip}}$（中段 $S_i$） | $\tau_{\text{prune}}$（后期 $C_i, E_i$） | 定位 |
| :--- | :---: | :---: | :---: | :--- |
| **`adaz_fast`** | $P_{90}$ | $P_{50}$ | $P_{75}$ | 极致速度与性价比 |
| **`adaz_balanced`** | $P_{80}$ | $P_{35}$ | $P_{50}$ | 质量与速度均衡 |
| **`adaz_quality`** | $P_{70}$ | $P_{15}$ | $P_{25}$ | 偏重细节质量 |

> **跨模型迁移特性**：由于 SDXL（4 通道 U-Net，$\varepsilon$-prediction）与 SD3.5-Medium（16 通道 MMDiT，Flow velocity prediction）的预测空间尺度不同，两者的**绝对阈值数值不同**（例如 `adaz_balanced` 下 $\tau_{\text{skip}}$ 在 SDXL 为 `0.0323`，在 SD3.5-Medium 为 `0.0664`）；但**分位数规则（`P80 / P35 / P50`）完全跨架构通用**，迁移到任何新模型仅需 2 分钟重新统计一次标准分布即可零人工调参落地。

---

## 4. 猜想验证：决策时间线、潜空间轨迹与无监督难度自适应

### 4.1 单样本逐步调度时间线

下图展示了 SDXL 在真实计数提示词（`counting_01`）上的 30 步调度记录：

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/policy-timeline.png"
    alt="Per-Step Policy Activation Timeline on SDXL counting_01"
    class="w-full max-w-3xl rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 4: SDXL 多物体计数样本上的在线信号曲线与 6 种方法逐步动作色块对比。
  </figcaption>
</figure>

- **前期精准纠偏**：曲率 $C_i$ 仅在步 2 与步 7 冲破阈值虚线（红色五角星），触发 2 次 M1 精确 Z 字回退，中后段零盲目回退；
- **中段零开销跨越**：步 14、17、20、23 落入平滑谷底（绿色色带），触发 4 次 M3 泰勒外推跳步（0 NFE）；
- **后段轻量化精修**：步 21–29 进入低能量区（黄色色带），触发 M2 剪枝关闭无条件分支（1 NFE）；
- **总账对比**：底部动作色块直观显示，`z_sampling` 前 20 步整片红块消耗 **120 NFE（13.30 s）**，而 `adaz_fast` / `adaz_balanced` 仅耗 **45 / 50 NFE（5.05 / 5.58 s）**。

### 4.2 潜空间 Z 字轨迹对比与无监督难度阶梯

我们在 **SD3.5-Medium** 上进一步抓取了包含每个反演中间态 $(x_t \to \tilde{x}_{t-1} \to \hat{x}_t \to x_{t-1})$ 的真实潜空间轨迹，并在 SDXL 上按 7 个任务类别统计了 `adaz_balanced` 的实际平均 NFE：

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/zigzag-2d-sd35m.png"
    alt="Actual 2D Latent Zigzag Trajectory Comparison on SD3.5-Medium"
    class="w-full max-w-4xl rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 5: SD3.5-Medium 真实潜空间 Z 字轨迹三联图（左：全程投影；中：前 0–9 步局部放大；右：相对 Standard 的累积 L2 偏移）。
  </figcaption>
</figure>

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/nfe-by-category.png"
    alt="Unsupervised Difficulty-Adaptive NFE Allocation Across 7 Prompt Categories"
    class="w-full max-w-xl rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 6: 完全无人工难度标签条件下，AdaZ-Balanced 在 7 类提示词上自发涌现的单调递增 NFE 阶梯（虚线为 Standard 固定 60 NFE）。
  </figcaption>
</figure>

1. **轨迹实证（Figure 5）**：放大前 10 步可见，原始 `Z-Sampling`（紫线）几乎每步都在盲目往返锯齿（17 次回退，107 NFE）；而 `AdaZ-Balanced`（红线）仅在 $i = 2, 3, 6$ 三个关键高曲率步打出精准 Z 字折返，中段以绿三角跳步推进（55 NFE）。右图累积偏移显示，红线全程稳稳高于纯一阶近似的蓝线 `Z²-Sampling`，证实了少量精准 M1 回退的不可替代性。
2. **无监督难度自适应（Figure 6）**：模型全程**不知道任何类别或难度标签**，却仅凭在线信号自发学会了“按难易给算力”——简单单物体仅需 **50.4 NFE**（快于 Standard），而最易出现幻觉的人体手部结构（**63.5 NFE**）与文字渲染（**72.0 NFE**）自动获得了更高反思预算。

<details class="my-5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
<summary class="cursor-pointer font-mono text-xs text-[var(--accent)]">展开深入辨析：两个常见几何与数值疑问（答辩 FAQ）</summary>

**Q1：为什么 Figure 5 左图中，Z-Sampling 落在正半轴（+28），而 Standard / $Z^2$ / AdaZ 落在负半轴（-60 ~ -20）？是不是方向相反？**

并非方向相反，而是坐标系投影的纯几何效应。绘图时横轴正方向定义为单位差向量 $\mathbf{u} = (x_0^{\mathrm{Z}} - x_0^{\mathrm{Std}})/\|x_0^{\mathrm{Z}} - x_0^{\mathrm{Std}}\|_2$，原点 `0` 设在共同初始纯噪声 $x_T$。由于高维空间的测度集中效应（Concentration of Measure），所有正常干净图像的潜变量范数几乎相等（$\|x_0\|_2 \approx \sqrt{D}\sigma$，落在相近的范数球面上），使得 $x_T$ 与两个终点近似构成等腰三角形，顶点垂足自然落在底边中间。以最左的 `Standard (-60)` 为基准看净位移：`Z² (+33)`、`AdaZ (+40)` 与 `Z-Sampling (+88)` **全部严格同向向右推进**；只是 Z-Sampling 做 17 次全量回退把原构图大幅重写（LPIPS 达 0.68）才跨过 0 点，而 AdaZ 在保住构图稳定的前提下沿同一方向推进了约一半距离。

**Q2：Figure 4 中为什么绿色跳步带右侧第一步的 $C_i$ 和 $S_i$ 会比左侧略微抬高？以及曲线贴合是否代表轨迹贴合？**

跳步步（如步 14）不执行前向计算，因此缓存的 `prev_g` / `prev_v` 仍停留在步 13；步 15 恢复前向时算的是**跨两步差分（$\Delta i = 2$）** $\|g_{15} - g_{13}\|_2 / \|g_{15}\|_2$，天然约为单步差分的 1.5–2 倍，下一正常步即回落（不涉及跨步差分的 $E_i$ 则无跳变）。此外，**一维标量曲线贴合不能直接等价于高维潜空间轨迹重合**——它证明的是“动力学光滑度与数值稳定性一致（跳步/剪枝未引发轨道发散）”，而真实的轨迹偏移应直接看 Figure 5 右图的 $\|x_i - x_i^{\mathrm{Std}}\|_2$ 与 LPIPS。

</details>

---

## 5. 实验设置与核心定量结果

### 5.1 实验环境与评价协议

- **硬件与精度**：消费级单卡 GPU（16 GB VRAM），PyTorch + Hugging Face `diffusers`，**原生 FP16 / BF16（零量化）**；SDXL 峰值显存 6.90 GB，SD3.5-Medium（文本编码后卸载至 CPU）去噪峰值显存 5.00 GB。
- **精确计时与计量**：在去噪网络上挂载 PyTorch `forward_pre_hook` 验证每条样本的**真实 NFE**；使用 CUDA Event 单独计时纯去噪延迟；同题所有方法严格共享初始噪声与随机种子。
- **评测基准与指标**：20 条分层诊断提示词（7 类幻觉场景）；使用人类审美偏好模型 **PickScore**、逐题对 Standard 的 **Win-Rate**、图文语义对齐 **CLIPScore** 以及结构偏离度 **LPIPS** 综合评估。

### 5.2 定量结果与 Pareto 前沿

#### 1) SDXL-Base-1.0（1024×1024, 30 步 DDIM）

| 方法 | 实测平均 NFE ↓ | 纯去噪延迟 (s) ↓ | 相对 Z 加速比 | PickScore ↑ | Win-Rate vs. Std ↑ | CLIPScore ↑ | LPIPS vs. Std |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `standard` | 60.0 | 6.63 | 2.02× | 23.01 | — | 29.70 | 0.000 |
| `standard_fast` (18 步) | **36.0** | **3.99** | 3.36× | 22.74 | 35% | 29.16 | 0.246 |
| `z2_fast` (18 步) | 36.0 | 4.01 | 3.34× | 22.75 | 40% | 29.26 | 0.239 |
| `z_sampling` (ICLR 2025) | 120.0 | 13.41 | 1.00× | **23.35** | 70% | **29.83** | 0.325 |
| `z2_sampling` (ACM MM 2026) | 60.0 | 6.74 | 1.99× | 23.23 | 70% | 29.42 | 0.120 |
| `static_hybrid` (固定调度) | 55.0 | 6.14 | 2.18× | 23.19 | 65% | 29.78 | 0.164 |
| **`adaz_fast` (Ours)** | **47.45 ± 6.82** | **5.32** | **2.52× (1.25× vs. Std)** | **23.15** | **80%** | **29.66** | 0.152 |
| **`adaz_balanced` (Ours)** | **56.70 ± 8.97** | **6.38** | **2.10× (1.04× vs. Std)** | **23.19** | **70%** | **29.70** | 0.168 |

#### 2) SD3.5-Medium（1024×1024, 28 步 Rectified Flow, $\eta = 0.25$）

| 方法 | 实测平均 NFE ↓ | 纯去噪延迟 (s) ↓ | 相对 Z 加速比 | PickScore ↑ | Win-Rate vs. Std ↑ | CLIPScore ↑ | LPIPS vs. Std |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `standard` | 56.0 | 10.70 | 1.86× | 23.08 | — | **29.90** | 0.000 |
| `z_sampling` (ICLR 2025) | 107.0 | 19.90 | 1.00× | **23.26** | **55%** | 29.47 | 0.384 |
| `z2_sampling` (ACM MM 2026) | 56.0 | 10.13 | 1.96× | 23.08 | **55%** | 29.42 | 0.113 |
| **`adaz_fast` (Ours)** | **45.95 ± 7.02** | **8.38** | **2.38× (1.28× vs. Std)** | **23.11** | **55%** | **29.45** | 0.187 |
| **`adaz_balanced` (Ours)** | **56.45 ± 6.47** | **10.27** | **1.94× (1.04× vs. Std)** | **23.12** | 50% | 29.38 | 0.217 |

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/pareto-sdxl.png"
    alt="PickScore vs NFE and Pure Denoising Latency Pareto Frontier on SDXL"
    class="w-full max-w-lg rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 7: SDXL 上的质量–效率 Pareto 前沿（越靠左上角越优）。adaz_fast 与 adaz_balanced 稳居最优前沿，打破简单缩步导致的质量骤降。
  </figcaption>
</figure>

核心结论非常清晰：
- **拒绝“一刀切降步”的画质坍塌**：直接减少步数的 `standard_fast` 与 `z2_fast` 虽然压低了延迟，但 PickScore 骤降、胜率跌至 **35%–40%**；而 `adaz_fast` 仅用 **47.5 NFE**，比 Standard 快 **1.25×**、比 Z-Sampling 快 **2.52×**，反而拿下了全场最高的 **80% 人类偏好胜率**。
- **跨架构稳定复现**：迁移到 MMDiT + Rectified Flow 架构的 **SD3.5-Medium** 后，`adaz_fast` 同样把延迟从 19.90 s 降至 **8.38 s（2.38× 加速，比 Standard 快 1.28×）**，同时保持高于 `standard` 和 `z2_sampling` 的 PickScore。

---

## 6. 跨架构视觉对比

以下展示两条典型复杂样本在两种骨干模型上的横向视觉对比（从左至右依次为 `standard`、`z_sampling`、`z2_sampling`、`adaz_balanced`、`adaz_fast`）：

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/grid-sdxl.png"
    alt="Qualitative Visual Comparison on SDXL counting_01"
    class="w-full rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 8: SDXL-Base-1.0 计数与属性绑定场景（counting_01），最右 adaz_fast 仅用 45 NFE 即保持干净光影与完整主体结构。
  </figcaption>
</figure>

<figure class="my-8 flex flex-col items-center">
  <img
    src="/images/blog/adaz-sampling-adaptive-zigzag-acceleration/grid-sd35m.png"
    alt="Qualitative Visual Comparison on SD3.5-Medium complex_01"
    class="w-full rounded-xl border border-[var(--border)] shadow-sm"
  />
  <figcaption class="mt-2.5 text-xs font-mono text-[var(--fg-subtle)] text-center">
    Figure 9: SD3.5-Medium 复杂多实体场景（complex_01），adaz_fast 在 2.38× 加速下依然清晰保留宇航服反光、马匹动态与吸管等细节。
  </figcaption>
</figure>

---

## 7. 小结

回顾整个 **AdaZ-Sampling** 的设计与验证过程，有几点实践体会值得沉淀：

1. **自适应的 Inference Acceleration**：一些提高质量的方法往往会带来一些额外的开销，借助一些中间的信号，我们可以判定哪些是关键步骤。在关键的地方用全量的优化，在不重要的地方适度放过，本质上是对资源的重新高效分配，类似“把钱花在刀刃上”，这种思想是普适的。
2. **training-free 框架的工程边界**：通过分位数自动校准 + `forward_pre_hook` 真实 NFE 校验，这套外环采样框架无需改动任何模型权重即可即插即用；未来可进一步在 DrawBench / GenEval 全量基准上探索结合缓存特征复用（如 TeaCache / TaylorSeer 块级跳算）以释放更大的端到端加速空间。

### 参考文献

- **Z-Sampling**: Bai et al., *Zigzag Diffusion Sampling: Diffusion Models Can Self-Improve via Self-Reflection*, ICLR 2025 (`arXiv:2412.10891`).
- **$Z^2$-Sampling**: Li et al., *$Z^2$-Sampling: Zero-Cost Zigzag Trajectories for Semantic Alignment in Diffusion Models*, ACM MM 2026 (`arXiv:2604.23536`).
- **Limited Interval Guidance**: Kynkäänniemi et al., *Applying Guidance in a Limited Interval Improves Sample and Distribution Quality in Diffusion Models*, NeurIPS 2024 (`arXiv:2404.07724`).
- **SADA / TaylorSeer**: Jiang et al., ICML 2025 (`arXiv:2507.17135`); Liu et al., ICCV 2025 (`arXiv:2503.06923`).
