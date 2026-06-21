# Daytrace

结构化的个人时间记录工具。用 24 小时时间轴记录一天中每个时间段做了什么，帮助回看真实行为、发现时间浪费与生活模式。

## 功能

- 24 小时纵向时间轴，每小时刻度 + 30 分钟浅分割线
- 时间段块按持续时间自动伸缩，颜色分类展示
- 新增 / 编辑 / 删除时间段记录（删除需二次确认）
- 表单校验：标题非空、结束晚于开始、时间段不重叠、00:00–24:00 内、15 分钟粒度
- 今日概览：已记录 / 未记录总时长、各分类时长占比
- 数据持久化到 localStorage，刷新不丢失
- 首次打开预置示例记录，便于理解用法
- 桌面端 / 移动端响应式适配

## 技术栈

- React 18 + TypeScript
- Vite 5
- Tailwind CSS 3
- Zustand 4（含 persist 中间件）

## 开发

```bash
npm install      # 安装依赖
npm run dev      # 启动开发服务器
npm run build    # 生产构建
npm run typecheck # 类型检查
```

## 数据存储

所有记录存储在浏览器 localStorage（key: `daytrace-store`），无后端。清除浏览器存储会丢失数据。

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
