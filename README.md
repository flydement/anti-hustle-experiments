# 无用快乐实验室 · Anti-Hustle Life Lab

一个按房间分开的反效率生活实验。馆藏覆盖十二个月、五种类型；印章墙是一张按本地日期点亮的月历。站点是 **Vite + TypeScript 多页静态页**，列表分页，数据变多时页面不会跟着变长。

> 今天只做一件小事。做完就够。

## 房间

| 页面 | 路径 | 做什么 |
| --- | --- | --- |
| 今日 | `/anti-hustle-experiments/` | 每天抽一件并固定到当天，可换一件，直接开始 |
| 馆藏 | `experiments.html` | 主题、状态、关键词、排序；每页 9 件；可标记想做 |
| 实验 | `experiment.html?id=exp-01` | 步骤可勾选、心情印章、快乐指数、手账、上一件 / 下一件 |
| 手账 | `journal.html` | 只看写下的话，按心情筛选，每页 6 条 |
| 印章 | `stamps.html` | 单月日历；左右切换月份；亮格是盖章那天 |
| 洞察 | `report.html` | 进度、主题、心情、本月印章与连续天数 |
| 工坊 | `studio.html` | 管理自创实验，每页 8 件 |
| 写实验 | `new.html` | 新建；`new.html?id=` 修改已有实验 |
| 印册 | `poster.html` | 1080 × 1520 海报预览与 PNG |
| 档案 | `data.html` | 导出、合并或替换恢复、清空本地手账 |

## 使用上的变化

- 今日实验按本地日期记住，刷新不会重新乱抽。
- 馆藏和手账分页，筛选写在网址里。
- 想做清单、步骤勾选和今日抽签一起存在浏览器里。
- 印章日历支持左右键换月，按 `T` 或「回到本月」跳回当前月，在空白处左右滑也能换月。
- 馆藏、手账、工坊可用左右键翻页；`/` 聚焦搜索，`Esc` 清空。馆藏搜索包含步骤和月份。实验页左右键切换相邻一件。
- 自创实验可以改，也可以从工坊删除。
- 旧的 `anti_hustle_lab_v1` / `v2` 数据仍会读入。备份升到 version 3，旧备份可以导入。

## 技术结构

```text
src/
├── pages/          # 十个独立页面
├── data/           # 九十个策展实验、主题、月份、印章、宣言
├── domain/         # 筛选、分页、今日抽签、统计
├── state/          # 校验、合并备份、localStorage
├── ui/             # 侧栏、卡片、分页、确认对话框
├── features/       # 海报
└── styles/         # 墨色侧栏 + 暖纸内容区
```

运行时没有前端框架。GitHub Pages 直接托管 `dist/`。

## 本地开发

需要 Node.js 22+：

```bash
npm ci
npm run dev
npm run typecheck
npm test
npm run preview
```

## GitHub Pages

推送到 `main` 后，GitHub Actions 会安装依赖、跑测试、构建，并把 `dist/` 部署到：

https://flydement.github.io/anti-hustle-experiments/

仓库 **Settings → Pages → Source** 需选择 **GitHub Actions**。
