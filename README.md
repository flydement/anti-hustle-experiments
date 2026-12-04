# 🧪 无用快乐实验室 · Anti-Hustle Life Lab

一个以 **Risograph 印刷 & 植物学田野手账** 为视觉语言的 30 天反效率生活实验网站。3.0 版本使用 **Vite + TypeScript 多页架构** 重构，运行时仍是零框架的静态页面。

> 允许自己每天浪费五到十五分钟，在没有任何 KPI 的地方悄悄开花。

## 页面与路由

| 页面 | 路径 | 能力 |
| --- | --- | --- |
| 首页 | `/anti-hustle-experiments/` | 今日抽签、进度环、印章墙、主题入口、推荐实验 |
| 实验目录 | `experiments.html` | 主题/状态/关键词筛选、排序、卡片/列表视图、URL 状态同步 |
| 实验手账 | `experiment.html?id=exp-01` | 实验步骤、田野笔记、心情印章、快乐评分、撤销/删除 |
| 自创实验 | `new.html` | 提交个人实验，移动端也可直接访问 |
| 松弛报告 | `report.html` | 完成统计、情绪分布、最近手账 |
| 海报印制 | `poster.html` | 1080 × 1520 Canvas 海报预览与 PNG 导出 |
| 手账数据 | `data.html` | 本地存储状态、JSON 导出、校验后合并/替换恢复 |

## 核心能力

- 30 个原创微实验，均匀覆盖感官重启、零门槛创作、慢节奏日常、温柔联结、诗意观察。
- 随机抽取未完成实验；全部完成后进入重温模式。
- 5 种心情印章、1–10 快乐指数、500 字田野笔记。
- 自创实验新增与删除，纳入目录、抽签和统计。
- Risograph 风格原创插画与高清纪念海报。
- localStorage 持久化，兼容旧版 `anti_hustle_lab_v1` 数据。
- 备份导入校验实验引用、ID 冲突、重复记录和字段类型。
- 存储失败不会继续显示成功；表单提供字段级错误。
- 原生 `dialog` 提供焦点约束、Esc 关闭和背景隔离。

## 技术结构

```text
src/
├── pages/          # 7 个独立 HTML 页面与页面级 TS 入口
├── data/           # 30 个实验、主题、印章、宣言等静态数据
├── domain/         # 筛选、随机抽取、统计、格式化等纯领域逻辑
├── state/          # 数据校验、持久化、备份导出
├── ui/             # 共享导航、Toast、弹窗、卡片、印章墙组件
├── features/       # Canvas 海报渲染
├── styles/         # 设计令牌、基础、组件、页面、响应式样式
└── types.ts        # 全量 TypeScript 类型
public/             # 本地 WebP 插画与 favicon
tests/              # 领域测试与生产构建检查
```

## 本地开发

需要 Node.js 22+：

```bash
npm ci
npm run dev
npm run typecheck
npm run build
npm test
npm run preview
```

## GitHub Pages 部署

推送到 `main` 后，GitHub Actions 会：

1. 安装锁定版本依赖；
2. 执行 TypeScript 检查、生产构建和自动化测试；
3. 将 `dist/` 上传为 Pages artifact；
4. 自动部署到 `https://flydement.github.io/anti-hustle-experiments/`。

首次部署前，请在仓库 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。之后推送 `main` 即可自动构建、测试并发布，无需手动上传构建产物。
