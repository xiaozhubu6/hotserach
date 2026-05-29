# 热点雷达 - 技术设计文档 (TECH_DESIGN.md)

> 基于 [PRD.md](./PRD.md) 编写

---

## 一、技术栈

| 层级 | 技术 | 版本 | 说明 |
|------|------|------|------|
| **前端框架** | Next.js | 15.x | App Router, SSR/ISR, API Routes |
| **前端语言** | TypeScript | 5.x | 全栈类型安全，strict 模式 |
| **前端样式** | Tailwind CSS | 4.x | 原子化 CSS |
| **前端状态** | SWR | latest | 数据获取 + 本地缓存 |
| **后端爬虫** | Python | 3.11+ | FastAPI + Playwright/requests |
| **缓存** | Redis | 7.x | 热点数据缓存, TTL 300s |
| **持久化** | PostgreSQL | 16.x | 热点历史、配置数据（MVP 可选） |
| **AI 服务** | 用户自选 | - | DeepSeek / Claude / OpenRouter 等，前端直接调用，API Key 由用户自行提供 |
| **部署(前端)** | Netlify | - | Next.js 原生支持 |
| **部署(后端)** | Railway / Render | - | Python FastAPI 服务 |

---

## 二、项目结构

```
trend-radar/
├── client/                             # Next.js 前端应用
│   ├── app/
│   │   ├── page.tsx                    # 首页 - 热搜看板 + AI 总览
│   │   ├── layout.tsx                  # 根布局
│   │   ├── globals.css                 # 全局样式 + 暗黑模式
│   │   ├── api/
│   │   │   └── hot/
│   │   │       ├── route.ts            # GET /api/hot 聚合接口
│   │   │       └── [source]/
│   │   │           └── route.ts        # GET /api/hot/:source
│   │   ├── components/
│   │   │   ├── HotBoard.tsx            # 热搜看板（2×2 网格）
│   │   │   ├── PlatformCard.tsx        # 单平台卡片
│   │   │   ├── HotItem.tsx             # 单条热搜
│   │   │   ├── SkeletonCard.tsx        # 骨架屏
│   │   │   ├── AIInsight.tsx           # 今日热点总览（自然语言段落）
│   │   │   ├── AIConfigModal.tsx       # AI 模型配置面板
│   │   │   ├── QuickRead.tsx           # AI 速读弹窗（点击单条热搜）
│   │   │   └── ChatBot.tsx             # AI 热搜助手聊天机器人
│   │   ├── hooks/
│   │   │   ├── useHotData.ts           # SWR 封装获取热搜
│   │   │   └── useAIInsight.ts         # AI 能力（总览/速读/聊天）
│   │   ├── types/
│   │   │   └── index.ts                # 全局类型定义
│   │   └── lib/
│   │       ├── constants.ts            # 平台配置、常量
│   │       └── storage.ts              # localStorage 封装
│   ├── mock/
│   │   └── hot.json                    # Mock 数据（4 平台 × 10 条）
│   ├── public/
│   │   └── logos/                      # 平台 SVG Logo
│   ├── next.config.js
│   ├── tsconfig.json
│   └── package.json
│
├── apps/crawler/                       # Python 爬虫服务（后续接入）
│   └── ...
│
├── docs/
│   └── architecture.svg                # 架构图
│
├── PRD.md
├── TECH_DESIGN.md                      # 本文档
└── RESEARCH.md
```

---

## 三、核心类型定义

### HotItem - 单条热搜

```typescript
// client/app/types/index.ts

export interface HotItem {
  rank: number;
  title: string;
  url: string;
  hot?: number;                          // 热度值，异常时显示 '-'
  trend: 'up' | 'down' | 'stable';
  isNew?: boolean;
}
```

### HotPlatform - 单平台热榜数据

```typescript
export interface HotPlatform {
  source: string;                        // weibo | zhihu | bilibili | xiaohongshu
  name: string;                          // 微博热搜 | 知乎热榜 | ...
  logo?: string;
  items: HotItem[];
  error?: string;                        // 抓取失败时的友好提示
}
```

### API 响应类型

```typescript
export interface ApiResponse<T> {
  success: boolean;
  updatedAt: string;                     // ISO 8601
  data?: T;
  error?: string;
}

export type HotListResponse = ApiResponse<HotPlatform[]>;
```

### AI 相关类型

```typescript
// AI 模型配置（localStorage 存储）
export interface AIConfig {
  provider: 'deepseek' | 'claude' | 'openrouter';
  apiKey: string;                        // base64 混淆存储
  model: string;
  updatedAt: string;
}

// 聊天消息
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
```

---

## 四、核心流程

### 4.1 用户访问首页 - 数据获取

```
用户浏览器
    ↓
Next.js (Netlify)
    ↓
SWR → GET /api/hot
    ↓
读 Redis 缓存
    ├── 命中 → 直接返回 (< 50ms)
    └── 未命中 → Python 爬虫抓取 → 写入 Redis → 返回
    ↓
SWR 写入 localStorage 离线缓存
    ↓
React 渲染 2×2 卡片网格
```

降级策略：
- Python 后端完全不可用（超时 5s）：SWR fallback 到 localStorage 缓存数据，提示"实时数据更新中"
- 单平台抓取失败：该平台卡片显示错误提示，其他平台正常展示

### 4.2 今日热点总览（AI 生成）

```
用户首次使用 → 弹出模型配置面板
    → 选择提供商 → 输入 API Key → 存入 localStorage
    ↓
用户点击「生成总览」
    ↓
前端从 localStorage 读取 Key
    ↓
组装 Prompt: 当前 4 平台热搜数据 → 要求输出官方简报风格的自然语言总结
    ↓
直接调用 AI API (DeepSeek/Claude/OpenRouter)
    ↓
返回一段 100-200 字自然语言文本
    ↓
渲染在页面顶部 AIInsight 组件中
```

**输出格式**：一段通栏文字（不列条目、不用 JSON），语言正式客观凝练，涵盖核心议题 + 跨平台传播特征 + 舆论基调。

### 4.3 AI 速读（点击单条热搜）

```
用户点击热搜条目
    ↓
弹出 QuickRead 面板
    ↓
显示: 热搜标题 + 来源 + 原文链接
    ↓
用户点击「生成热搜摘要」
    ↓
前端读取 localStorage Key → 直接调用 AI API
    ↓
Prompt: 事件核心 + 引发关注原因 + 创作方向建议 (≤120字)
    ↓
渲染摘要文本，支持重新生成
```

### 4.4 AI 聊天机器人

```
用户点击右下角 💬 浮动按钮
    ↓
弹出 ChatBot 对话框
    ↓
System Prompt: 注入当前热搜数据作为上下文
    ↓
用户提问 → 前端读取 Key → 调用 AI API
    ↓
返回回答，支持继续追问（保有多轮对话历史）
```

---

## 五、接口规范

### 5.1 成功响应 — GET /api/hot

```json
{
  "success": true,
  "updatedAt": "2026-05-29T09:30:00+08:00",
  "data": [
    {
      "source": "weibo",
      "name": "微博热搜",
      "logo": "/logos/weibo.svg",
      "items": [
        { "rank": 1, "title": "某某事件", "url": "https://s.weibo.com/weibo?q=...", "hot": 5201314, "trend": "up" }
      ]
    },
    {
      "source": "zhihu",
      "name": "知乎热榜",
      "logo": "/logos/zhihu.svg",
      "items": []
    },
    {
      "source": "bilibili",
      "name": "B站热搜",
      "logo": "/logos/bilibili.svg",
      "items": []
    },
    {
      "source": "xiaohongshu",
      "name": "小红书",
      "logo": "/logos/xiaohongshu.svg",
      "items": []
    }
  ]
}
```

### 5.2 失败响应示例

**单平台失败（其他正常）**：

```json
{
  "success": true,
  "updatedAt": "2026-05-29T09:30:00+08:00",
  "data": [
    { "source": "weibo", "name": "微博热搜", "items": [], "error": "数据获取中，请稍后刷新" },
    { "source": "zhihu", "name": "知乎热榜", "items": [{ "rank": 1, "title": "...", "url": "...", "hot": 2800, "trend": "up" }] }
  ]
}
```

**后端完全不可用**：

```json
{
  "success": false,
  "updatedAt": "2026-05-29T09:30:00+08:00",
  "error": "服务暂时不可用，已展示缓存数据",
  "data": null
}
```

---

## 六、前端数据方案

### SWR 缓存

```
GET /api/hot → SWR dedupingInterval: 5000ms
  → localStorage offline cache (fallback)
  → 降级: import mock/hot.json
```

### localStorage 存储

| Key | 内容 | 说明 |
|-----|------|------|
| `trendradar-hot-cache` | 上次成功的热搜数据 | SWR fallback |
| `trendradar-ai-config` | 模型提供商 + API Key + 模型名 | Key 做 base64 混淆 |
| `trendradar-ai-insight` | 上次生成的总览文本 | 缓存 1 小时 |

---

## 七、开发环境

### 开发代理 (next.config.js)

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/hot/:path*',
        destination: 'http://localhost:8000/hot/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
```

### 启动命令

```bash
cd client
npm run dev    # localhost:3000
```

> MVP 阶段使用 mock 数据，无需启动 Python 后端即可开发。

---

## 八、架构示意

![系统架构图](./docs/architecture.svg)

### 架构说明

| 组件 | 职责 | 部署 |
|------|------|------|
| **Next.js App** | 页面渲染、API Routes | Netlify |
| **mock/hot.json** | MVP 阶段静态数据源 | 前端内置 |
| **Python FastAPI** | 数据抓取、Redis 写入（后续接入） | Railway / Render |
| **Redis** | 热点数据缓存 TTL 5min（后续接入） | 云托管 |
| **localStorage** | SWR 离线缓存、AI 配置存储 | 浏览器端 |
| **AI API** | 用户自选模型，前端直接调用 | 第三方（用户自备 Key） |
| **平台 API** | 微博/知乎/B站/小红书公开数据 | 第三方 |

---

*文档版本：v2.0*
*更新日期：2026-05-29*
