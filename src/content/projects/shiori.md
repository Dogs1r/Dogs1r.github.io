---
title: "Shiori (栞)"
subtitle: "Minimalist arXiv paper & LaTeX note manager for researchers"
description: "A fast local-first CLI & Markdown organizer that fetches arXiv BibTeX metadata, syncs PDF annotations, and exports clean literature review tables."
category: "Web & Creative"
year: "2025"
lang: "zh"
featured: true
order: 4
metrics: "Local-first · CLI + Markdown"
tags: ["TypeScript", "CLI", "arXiv", "LaTeX"]
github: "https://github.com/your-username/shiori"
---

## 简介

**Shiori（栞，意为“书签”）** 是一个为 CS/AI 学生打造的本地优先论文笔记工具。只需输入一个 arXiv ID，它便会自动拉取元信息、生成规范的 BibTeX 条目，并在你的 Markdown 知识库中创建结构化的阅读模板。

## 核心特性

- **一键解析 arXiv**：自动获取标题、作者、摘要与 PDF 下载链接。
- **LaTeX 公式友好**：支持将常用推导片段保存为可复用宏模板。
- **零锁定纯文本**：所有笔记均为标准 Markdown + YAML Frontmatter，可直接同步到本个人主页博客中。

```bash
shiori add 2407.01449 --tags "vlm,kv-cache,efficient-ml"
```
