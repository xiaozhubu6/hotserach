# AGENTS.md - AI 开发指令

> 本文档是给 AI 助手的开发指令。在协助开发本项目时，请严格遵守以下规则。

---

## 1. 项目定位

**热点雷达** —— 面向自媒体创作者的多平台热搜聚合 + AI 热点分析工具。

核心功能：
- **多平台热搜看板**：微博、知乎、B站、小红书 4 平台 2×2 卡片网格
- **今日热点总览**：AI 生成的自然语言简报（100-200 字官方简报风格）
- **AI 速读**：点击单条热搜，AI 用 3-5 句话速读摘要
- **AI 聊天助手**：右下角浮动按钮，对话基于实时热搜上下文

无用户登录，无权限系统。AI 功能需用户自备 API Key，Key 仅存储在浏览器 localStorage 中。

---

## 2. 技术栈（严禁擅自更改）

### 前端

| 技术 | 用途 | 不可替代 |
|------|------|---------|
| Next.js 15 (App Router) | 框架 | 不接受 Pages Router |
| TypeScript 5 | 语言 | 必须 strict 模式 |
| Tailwind CSS 4 | 样式 | 不接受 CSS Modules / styled-components |
| SWR | 数据获取/缓存 | 不接受 React Query |

### 后端

| 技术 | 用途 |
|------|------|
| Python 3.11+ | 语言 |
| FastAPI | Web 框架 |
| Playwright / requests | 数据抓取 |
| Redis | 缓存层 |
| PostgreSQL | 持久化（MVP 可选） |

### AI

- 用户自选模型：DeepSeek / Claude / OpenRouter
- **前端直接调用** AI API，API Key 由用户自行提供
- Key 仅存储在浏览器 localStorage 中（base64 混淆），**绝不发送到本项目后端**

### 部署

| 组件 | 平台 |
|------|------|
| 前端 | Netlify |
| Python 后端 | Railway / Render / 阿里云 |

---

## 3. 代码规范

### TypeScript

- **必须**开启 `strict: true`
- 所有函数参数和返回值必须有类型注解
- 禁用 `any`。如需绕过类型检查，使用 `unknown` + 类型守卫
- 接口名使用 `PascalCase`：`HotItem`, `ApiResponse`, `ChatMessage`
- React 组件文件使用 `PascalCase`：`HotBoard.tsx`, `PlatformCard.tsx`
- Hook 文件使用 `camelCase` 且以 `use` 开头：`useHotData.ts`, `useAIInsight.ts`
- 工具函数文件使用 `camelCase`：`constants.ts`, `storage.ts`

```typescript
// ✅ 正确
interface HotItem {
  rank: number;
  title: string;
  url: string;
  hot?: number;
  trend: 'up' | 'down' | 'stable';
}

const HotCard: React.FC<{ platform: HotPlatform }> = ({ platform }) => {
  return <div>...</div>;
};

// ❌ 错误
function HotCard(props) {  // 缺少类型
  return <div>...</div>;
}
```

### Python

- 遵循 PEP 8
- 使用类型注解（`typing` 模块）
- 异步函数优先使用 `async/await`
- 路由函数必须有 docstring 说明接口用途
- 异常必须捕获并转换为 HTTP 异常，禁止裸抛

```python
# ✅ 正确
async def fetch_weibo() -> List[HotItem]:
    """抓取微博热搜 Top 10"""
    try:
        # ...
    except Exception as e:
        logger.error(f"Weibo fetch failed: {e}")
        raise HTTPException(status_code=503, detail="数据获取失败")

# ❌ 错误
def fetch_weibo():  # 缺少类型注解
    r = requests.get(url)  # 裸调用，无异常处理
    return r.json()
```

### Tailwind CSS

- 优先使用 Tailwind 工具类，**禁止**写自定义 CSS 文件
- 颜色使用 Tailwind 预设色板，品牌色允许通过 inline style 绑定变量
- 响应式断点：`md:` (平板), `lg:` (桌面)
- 暗黑模式通过 `dark:` 前缀支持

---

## 4. 文件组织约定

### 前端目录

```
client/
├── app/
│   ├── page.tsx               # 首页 - 组装所有区块
│   ├── layout.tsx             # 根布局
│   ├── globals.css            # Tailwind + 暗黑模式
│   ├── api/hot/               # API Routes（代理/返回 mock）
│   ├── components/            # React 组件（PascalCase）
│   │   ├── HotBoard.tsx       # 热搜看板（2×2 网格容器）
│   │   ├── PlatformCard.tsx   # 单平台卡片
│   │   ├── HotItem.tsx        # 单条热搜行
│   │   ├── SkeletonCard.tsx   # 骨架屏
│   │   ├── AIInsight.tsx      # 今日热点总览（自然语言段落）
│   │   ├── AIConfigModal.tsx  # AI 模型配置面板
│   │   ├── QuickRead.tsx      # AI 速读弹窗
│   │   └── ChatBot.tsx        # AI 聊天助手
│   ├── hooks/                 # 自定义 Hook（camelCase, use-xxx）
│   ├── types/                 # 类型定义（index.ts 导出全部）
│   └── lib/                   # 工具函数、常量
├── mock/hot.json              # Mock 数据（4 平台 × 10 条）
└── public/logos/              # 平台 SVG Logo
```

### 后端目录

```
apps/crawler/
├── app/
│   ├── main.py                # FastAPI 入口
│   ├── routers/               # 路由层
│   ├── services/              # 业务逻辑（每个平台一个文件）
│   ├── models/                # Pydantic 模型
│   ├── cache/                 # Redis 封装
│   └── utils/                 # 工具函数
└── ...
```

---

## 5. 组件职责边界

| 组件 | 职责 | 不可放入 |
|------|------|---------|
| `page.tsx` | 状态管理、数据编排、组件组装 | 复杂 UI 标记 |
| `HotBoard.tsx` | 2×2 网格容器、空状态、骨架屏调度 | 单条热搜的业务逻辑 |
| `PlatformCard.tsx` | 单平台卡片渲染、品牌色装饰线 | 数据获取 |
| `HotItem.tsx` | 单条热搜行（排名、趋势、标题、热度） | 点击后的业务处理 |
| `AIInsight.tsx` | 总览段落渲染、加载态、错误态 | AI 调用逻辑 |
| `QuickRead.tsx` | 速读弹窗 UI | AI 调用逻辑 |
| `ChatBot.tsx` | 聊天面板 UI、消息列表、输入区 | AI 调用逻辑 |

**原则**：组件只管渲染，AI 调用逻辑集中在 `useAIInsight` hook 中。

---

## 6. AI 调用规范

### API Key 安全

- Key 仅存储在 `localStorage` 中（base64 混淆），**绝不发送到本项目后端**
- 所有 AI 调用由前端直接发起，不经由后端代理
- 配置面板打开时回填已有提供商和模型名，Key 输入框默认留空

### Prompt 设计

- **总览**：4 平台综合分析 → 官方简报风格，100-200 字自然语言段落
- **速读**：单条热搜 3-5 句话摘要，≤ 120 字
- **聊天**：System Prompt 注入实时热搜上下文，回答必须基于热搜数据

### 错误处理

- AI 服务异常**不得影响热搜看板**的正常展示
- 未配置 Key：提示"请先配置模型和 API Key"
- Key 无效 (401)：提示"API Key 无效，请检查后重试"
- 超时/限流 (429)：提示用户稍后重试
- 文案生成失败：保留用户已输入内容，支持重新生成

---

## 7. 缓存规范

### 前端

- SWR：`dedupingInterval: 5000ms`
- localStorage 离线缓存：上次成功数据 + AI 总览文本（1 小时）
- 后端不可用时，fallback 到 localStorage 缓存 → 最后降级到 mock 数据

### 后端（后续接入）

- Redis Key：`hot:{source}`、`lock:{source}`
- 热点数据 TTL：300 秒
- 互斥锁 TTL：30 秒
- 缓存穿透防护：非法 source 缓存空结果 60 秒

---

## 8. 性能要求

| 指标 | 目标 |
|------|------|
| 首屏加载 | < 3s（国内网络） |
| API 响应（mock） | < 200ms |
| AI 总览生成 | < 10s |
| AI 速读生成 | < 12s |
| 聊天回复 | < 15s |

---

## 9. 安全与合规

- 爬虫遵守 `robots.txt`，频率 ≤ 1 次/分钟
- AI 内容标注"AI 生成，请核实后使用"
- CORS 严格配置，禁止 `*`
- API 限流：单 IP 100 次/分钟
- 敏感词过滤：政治、暴力、谣言类热点不展示 AI 分析
- 页脚：数据来源声明 + 非商用免责 + GitHub 链接

---

## 10. 禁止事项（DO NOT）

| 禁止项 | 原因 |
|--------|------|
| 引入用户登录/权限系统 | PRD 明确不做 |
| 使用 Pages Router | 项目基于 App Router |
| 写自定义 CSS 文件 | 统一用 Tailwind |
| 使用 `any` 类型 | 破坏类型安全 |
| 裸抛异常 | 导致前端白屏 |
| 把 AI Key 发送到后端 | 安全红线 |
| CORS 开放 `*` | 安全隐患 |
| 爬虫频率 > 1次/分钟 | 合规风险 |
| 在爬虫代码中写死密钥 | 用环境变量 |
| 把前端组件放进 crawler 目录 | 目录职责混乱 |

---

## 11. 参考文档

- [PRD.md](./PRD.md) —— 产品需求
- [TECH_DESIGN.md](./TECH_DESIGN.md) —— 技术设计
- [RESEARCH.md](./RESEARCH.md) —— 调研结论

---

*文档版本：v2.0*
*更新日期：2026-05-29*
