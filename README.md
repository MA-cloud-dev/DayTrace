# Daytrace

结构化的个人时间记录工具。用 24 小时时间轴结构化记录用户一天的行为。它不是传统日记，也不是待办清单，核心是让用户用更低成本把一天转成可回看的时间块，并通过时间轴发现生活和学习模式。

## 功能

### 核心
- 24 小时纵向时间轴，每小时刻度 + 30 分钟浅分割线
- 时间段块按持续时间自动伸缩，颜色分类展示
- 新增 / 编辑 / 删除时间段记录（删除需二次确认）
- 表单校验：标题非空、结束晚于开始、时间段不重叠、00:00–24:00 内、15 分钟粒度
- 数据持久化到 localStorage，刷新不丢失

### 时间轴交互
- **点击选择创建**：在时间轴空白处点击起点和终点，直接生成时间块草稿（吸附 15 分钟，冲突时红色提示，Esc 取消）
- **日期切换**：顶部前/今/后按钮，可查看任意日期记录
- **当前时间线**：查看今天时显示红色横线标记当前时刻
- **未记录可视化**：空白时段以浅灰虚线块显示，今天只统计到当前时间

### 自然语言记录（AI）
- 输入一段自然语言描述，调用 DeepSeek API 解析为多个时间块草稿
- 草稿可编辑时间/标题/分类，冲突项标红自动跳过
- 确认后批量导入当天时间轴
- 需配置 `.env.local` 中的 `VITE_DEEPSEEK_API_KEY`

### 模板能力
- 保存当天记录为命名模板（如"考研学习日"）
- 导入模板时支持三种冲突策略：取消 / 覆盖 / 仅导入不冲突部分
- 支持删除模板

### 视图模式
- **精确模式**：按真实时间比例展示，支持点击选择编辑
- **紧凑模式**：空白折叠、块固定高，用于快速回看复盘（只读）

### 今日概览
- 已记录 / 未记录总时长（今天截至当前时间）
- 各分类时长占比
- 桌面端 sticky 固定

## 技术栈

- React 18 + TypeScript
- Vite 5
- Tailwind CSS 3
- Zustand 4（含 persist 中间件）
- DeepSeek API（自然语言解析）

## 开发

```bash
npm install       # 安装依赖
npm run dev       # 启动开发服务器
npm run build     # 生产构建
npm run typecheck # 类型检查
```

## 配置 AI（可选）

复制 `.env.example` 为 `.env.local`，填入 DeepSeek API Key：

```
VITE_DEEPSEEK_API_KEY=sk-your-key-here
```

未配置 Key 时自然语言功能会提示错误，但不影响其他功能。

## 数据存储

| localStorage key | 内容 |
|------------------|------|
| `daytrace-store` | 时间记录 |
| `daytrace-templates` | 模板 |

清除浏览器存储会丢失数据。

## 分类

| 分类 | 标识 | 颜色 |
|------|------|------|
| 学习 | study | 蓝色 |
| 工作 | work | 绿色 |
| 生活 | life | 橙色 |
| 休息 | rest | 青色 |
| 娱乐 | entertainment | 红色 |
| 社交 | social | 紫色 |
| 运动 | sport | 黄色 |
| 其他 | other | 灰色 |

## 目录结构

```
src/
├── types/index.ts           # 类型定义
├── constants/categories.ts  # 8 个分类配置
├── utils/
│   ├── time.ts              # 时间换算 / 重叠检测
│   └── validation.ts        # 表单校验
├── store/useEntriesStore.ts # Zustand store + 持久化
└── components/
    ├── TimelinePage.tsx     # 主页面
    ├── DateHeader.tsx       # 顶部日期
    ├── TimelineGrid.tsx     # 24 小时时间轴
    ├── TimeBlock.tsx        # 时间段块
    ├── EntryForm.tsx        # 新增/编辑表单
    ├── DailySummary.tsx     # 今日概览
    ├── ConfirmDialog.tsx    # 删除确认
    └── CategoryBadge.tsx    # 分类标签
```
