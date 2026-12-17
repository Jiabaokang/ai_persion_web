# 任务进度追踪

> 每完成一个任务追加一行。Commit hash 用于回溯。Token 紧张时，这是恢复会话的唯一依据。

## 2026-12-17 灵感移至写作后台

- ✅ `V1.0.13` 将私密灵感入口移至管理导航。桌面侧栏和手机抽屉只列出 AI 资讯、笔记、文章、公众号、在线 2FA。保留 `/inspiration` 登录保护。
- ✅ 本地 166 项测试通过。Chrome 公开导航和临时库管理员读写检查见 `design-qa.md`。

## 2026-12-17 写作后台入口与权限

- ✅ 公开侧栏、手机抽屉和页脚移除后台及登录链接，保留六个栏目、侧栏寄语和原有灵感登录要求。
- ✅ 站主直接访问 `/admin`。登录和会话只接受 `ADMIN_USERNAME` 指定的账号，旧账号不能查看私密内容或写入。无需迁移数据库。
- ✅ 本地通过类型检查、Lint、165 项测试、生产构建、Chrome 桌面及手机视口检查和临时库权限验证。验收步骤见 `design-qa.md`，发布标签为 `V1.0.12`。

## 2026-11-29 在线 2FA

- ✅ 新增公共 `/2fa` 页面，复用暖纸布局；桌面侧栏和手机更多抽屉增加入口，移动底栏前三项保持原顺序。
- ✅ 浏览器 Web Crypto 本地 TOTP，无 Google API、服务端请求、新依赖或数据库变更。支持每行一个 Base32 密钥或 otpauth 链接、最多 50 行、自动刷新、复制和清空；URI 支持 SHA1/256/512、6/8 位及自定义周期。
- ✅ 编辑、清空或离开页面撤销旧状态；复制前校验实时周期，错误行独立反馈，不回显密钥，不写存储或 URL。
- ✅ Node 22.22.2 / pnpm 10.33.1：typecheck、lint、38 文件 / 160 测试、build、diff check 通过；独立代码审查无重要发现。
- ✅ 现有 Chrome 会话验证桌面 1440×1024、手机 390×844、320px 宽度，横向溢出 0；生成、换码、复制、清空、刷新与移动导航通过。真实手机、Safari 和读屏器未测。
- 功能提交：`1e4c0e6`；规格与实现计划见 `docs/superpowers/` 中 `2026-11-29-online-2fa*`，验收见 `design-qa.md`。发布版本使用 `V1.0.11`，部署结果以 GitHub Actions 为准。
- 工作区保护：原有 `docs/Mechanical-Butterfly.html`、`docs/Papilio_Mechanica.html` 未跟踪文件保持不变。

## 2026-09-22 生长中的笔记：公共页改版完成

- ✅ 用户选定第三版，保留暖纸配色；桌面窄侧栏/宽正文，手机品牌栏/底栏/更多抽屉，AI 资讯第一位。
- ✅ 首页依次展示 AI 资讯、公开笔记和文章；`/blog` 恢复完整文章列表，阅读目录按需折叠。
- ✅ 资讯搜索、筛选、本站详情与来源保留；优化手机正文、长代码/表格滚动，替换透明水墨枝叶，补齐动态导航图标。
- ✅ 公开笔记允许访客阅读，私密/草稿仍由服务端拦截；无 Cookie 实测公开 200、私密/草稿 404，后台/灵感 302。
- ✅ Node 22.22.2 / pnpm 10：typecheck、lint、35 文件 / 122 项测试、build、diff check 通过；1440px、768px、390px、320px 浏览器检查完成。
- ✅ 参考图与最终截图、交互证据和验收边界见 [`../design-qa.md`](../design-qa.md)；接力清单、详细计划和设计规格同步。
- 本轮仅本地实现与验收，尚未提交或部署。后台进一步改版留待后续阶段。原有 FTS 迁移及安全部署文档改动保持原样。

## 2026-09-19 AI 导航与博客合并

- ✅ AI 导航调整为侧栏第一项，并以服务端缓存方式接入 AIHOT 精选资讯与热点 API。
- ✅ 首页与博客合并：`/` 为博客列表，`/blog` 永久跳转到 `/`，其他公共入口同步去重。
- ✅ 删除旧 `tool.lu` 静态 JSON、抓取脚本和教程推荐位。
- ✅ 新增 `dev` 开发分支、`main` 发布与递增 annotated Tag 的长期协作规则。
- ✅ 本地 API、桌面端、390 × 844 移动端、114 项测试和生产构建验证通过；详细记录见根目录 `design-qa.md`。

## 2026-09-19 AIHOT 全量接入与本站详情页

- ✅ 补齐 AIHOT REST API v1 全部 9 个端点：`items`、`hot-topics`、`stories/{publicId}`、`dailies`、`dailies/latest`、`dailies/{date}`、`codex-resets`、`selected/snapshot`、`selected/changes`。
- ✅ 新增本站详情页 `pages/ai/[id].vue`，展示 AI 导读、评分、推荐理由、来源与热点事件时间线；列表与热点点击不再跳转 AIHOT。
- ✅ 新增日报归档 `pages/ai/daily/index.vue` 与单日日报 `pages/ai/daily/[date].vue`。
- ✅ 首页按功能分区展示：分类筛选与搜索、当前热点、AI 日报卡、Codex 重置动态、精选时间流；`snapshot` + `changes` 仅作服务端同步能力。
- ✅ 保留「数据来源：AIHOT」署名；详情页只外链原始新闻来源。旧入口 `/ai/items/:id` 以 301 跳转到 `/ai/:id`。
- ✅ 修复 P0：`pages/ai.vue` 作为父路由吞掉 `/ai/**` 子页面，下沉为 `pages/ai/index.vue` 并补回归测试。
- ✅ 热点条目滑出精选窗口时用 `mode=all&q=<标题>` 回查补齐摘要与评分。
- ✅ `pnpm lint`、`pnpm typecheck`、`pnpm test:run`（34 文件 / 121 项）、`pnpm build` 全部通过；实测证据见根目录 `design-qa.md`。

## 历史接力任务（2026-07-11）

暖纸风整站改造任务 1–10 已全部完成并提交；任务 10 commit 为 `49ec365`，桌面端、移动端、Markdown 主流程、参考图视觉 QA 和最终全量门禁均已通过。

- 高层状态与接力规则：[`20260711115524+暖纸风整站改造任务接力清单.md`](20260711115524+暖纸风整站改造任务接力清单.md)
- 设计规格：[`superpowers/specs/2026-07-11-warm-paper-site-redesign-design.md`](superpowers/specs/2026-07-11-warm-paper-site-redesign-design.md)
- 详细计划：[`superpowers/plans/2026-07-11-warm-paper-site-redesign.md`](superpowers/plans/2026-07-11-warm-paper-site-redesign.md)

后续迭代以接力清单、暖纸设计规格、实现计划和 `design-qa.md` 为当前基线，不恢复已废弃的极光/玻璃视觉。

> 下方 I0 等极光/玻璃视觉条目属于 2026-06 的历史实现记录，已经被 2026-07 暖纸“编辑手记”改造取代，不是当前运行时设计基线。

## 格式

```
| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
```

状态：`✅ 完成` / `🔄 进行中` / `⏸ 暂停` / `❌ 跳过`

## Commit 规范（2026-06-22 定）

- **类型前缀**保持英文：`feat` / `fix` / `docs` / `chore` / `refactor` / `test` / `style` / `perf` / `ci` / `build`
- **冒号后描述**用中文
- 例：`feat: 添加登录页面` / `fix: 修复 SQLite 连接泄漏` / `chore: 升级 pnpm 到 10.x`
- 原因：conventional-commits 工具链（commitlint、release-please、semantic-release）均按英文类型识别

## 任务清单（25 MVP + 7 增强）

### 阶段 0 - 脚手架

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| 0 | 项目初始化 | ✅ | `22486c7` (6 commits) | 2026-06-22 | 见下"任务 0 详情" |
| 1 | Nuxt 3 + TS 脚手架 | ✅ | `5bdfbfb` | 2026-06-22 | 与任务 0 合并实现 |
| 2 | UnoCSS + Lint 工具链 | ✅ | `5bdfbfb` | 2026-06-22 | @nuxt/eslint + UnoCSS shortcuts |
| 3 | Vitest 测试框架 | ✅ | `5bdfbfb` | 2026-06-22 | 配置 + 3 个示例测试文件 |

### 任务 0 详情（6 个子 commit）

```
40d0646 chore: 添加项目根级配置（gitignore/env/prettier/license/nvmrc）
29bb15d chore: 添加构建工具链配置（nuxt/uno/vitest/eslint/tsconfig）
f44a9ef chore: 添加项目依赖（package.json + pnpm-lock.yaml）
18d3dff feat: 添加 Nuxt 应用骨架（app/error/page/layout/api）
3aa5ba6 feat: 创建前后端目录结构占位（含 .gitkeep）
22486c7 docs: 添加 README 和任务进度追踪
```

**关键产物**：
- `.gitignore` / `.env.example` / `.nvmrc` / `LICENSE` / `.prettierrc.json`
- `nuxt.config.ts` / `uno.config.ts` / `vitest.config.ts` / `eslint.config.mjs` / `tsconfig.json`
- `package.json`（Nuxt 3 + UnoCSS + VueUse + Vitest + ESLint）
- `app.vue` / `error.vue` / `pages/index.vue` / `layouts/default.vue`
- `server/api/health.get.ts`（健康检查接口）
- `assets/css/tokens.css` / `assets/css/main.css`（设计令牌 + 全局样式）
- 9 个空目录（含 `.gitkeep`）：components / composables / public / scripts / server/{db,utils,middleware} / tests/{unit,e2e}
- `README.md` / `docs/progress.md`

**验证**：`pnpm exec nuxt prepare` 通过，`.nuxt/` 已生成。`pnpm dev` 未运行（避免占端口）。

### 任务 1/2/3 详情（3 子 commit）

```
5bdfbfb chore: 任务 1/2/3 收尾（ESLint 升级 + Vitest 拆分 + 示例测试）
```

**关键产物**：
- `nuxt.config.ts`：注册 `@nuxt/eslint` 模块 + 启用 stylistic
- `eslint.config.mjs`：用 `withNuxt` + ignores（`prototype/**` 等）
- `vitest.config.ts`：改用纯 `vitest/config`（避免 @nuxt/test-utils/config 兼容问题）
- `package.json`：新增 `unocss` 直接依赖（用于 createGenerator 测试）
- `.nuxtrc`：自动生成
- `server/utils/health.ts`：纯函数，便于单测
- `server/api/health.get.ts`：薄包装，调用 utils
- `tests/unit/server/health.test.ts`：4 个测试
- `tests/unit/css/tokens.test.ts`：3 组测试
- `tests/unit/config/shortcuts.test.ts`：UnoCSS shortcuts 生成测试

**验证**：`pnpm test:run` 25/25 通过，`pnpm lint` 0 错误。

### 阶段 1 - 原型迁移

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| I0 | 设计令牌迁移 | ✅ | `92e1476` + `edacc8e` | 2026-06-22 | 见下"I0 详情" |
| I1 | 公共布局迁移 | ✅ | `6967d49` + `b713c62` | 2026-06-23 | 6 组件 + 布局 + 测试（61/61） |
| I2 | 公共 composables | ✅ | `8f2f6d7` + `850f48b` | 2026-06-23 | theme/drawer/filter/scrollSpy（73/73） |

### 任务 I0 详情

```
92e1476 feat(I0): 设计令牌迁移（CSS 变量 + UnoCSS shortcuts + 极光背景）
edacc8e test(I0): 补全设计令牌和极光背景的断言
```

**关键产物**：
- `assets/css/tokens.css` 扩展：完整颜色 / 玻璃 / 极光 / 圆角 / 动效 / 浅色主题覆盖
- `assets/css/aurora.css`：极光背景动画（keyframes + 移动端简化 + prefers-reduced-motion）
- `nuxt.config.ts`：注册 `aurora.css` 到全局 CSS
- `uno.config.ts` shortcuts：
  - `glass` / `glass-strong`（玻璃拟态卡片）
  - `gradient-text`（渐变文字）
  - `container`（响应式容器）
  - `section`（章节垂直内边距）
  - `stack` / `stack-lg` / `stack-xl`（垂直堆叠）
- `tests/unit/css/aurora.test.ts`：6 个测试

**验证**：`pnpm test:run` 39/39 通过（13 个 shortcuts 测试 + 18 个 tokens 测试 + 4 个 health 测试 + 6 个 aurora 测试）。`pnpm lint` 0 错误。

### 阶段 1 - Nuxt 基础

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| 1 | Nuxt 3 + TS 脚手架 | ⏸ | - | - | 与任务 0 合并实施 |
| 2 | UnoCSS + Lint 工具链 | ⏸ | - | - | 基础版已含，I0 扩展 |
| 3 | Vitest 测试框架 | ⏸ | - | - | 配置文件已写入 |

### 阶段 2 - 数据层

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| 4 | Drizzle ORM + better-sqlite3 | ✅ | `82bc0d0` | 2026-06-22 | |
| 5 | users 表 schema + 迁移 | ✅ | `f3c2126` | 2026-06-22 | |
| 6 | contents / tags / assets / sessions | ✅ | `53bfefc` | 2026-06-23 | |
| 7 | FTS5 虚表 + 触发器 | ✅ | - | 2026-06-23 | |

### 阶段 4 - 鉴权层

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| 8 | bcrypt + session token | ✅ | - | 2026-06-23 | |
| 9 | 登录失败计数器 | ✅ | - | 2026-06-23 | |
| 10 | 登录/登出/me API | ✅ | - | 2026-06-23 | |
| 11 | auth 中间件 | ✅ | - | 2026-06-23 | |

### 阶段 5 - 业务功能

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| 12 | login 页面 | ✅ | - | 2026-06-23 | |
| 13 | Markdown 工具 | ✅ | - | 2026-06-23 | |
| 14 | contents CRUD API | ✅ | - | 2026-06-23 | |
| 15 | tags CRUD API | ✅ | - | 2026-06-23 | |
| 16 | TipTap 编辑器 | ✅ | - | 2026-06-23 | |
| 17 | 管理后台 | ✅ | - | 2026-06-23 | |
| 18 | 公开页面 | ✅ | - | 2026-06-23 | |
| 19 | 公众号页面 | ✅ | - | 2026-06-23 | |
| 20 | 私密页面 | ✅ | - | 2026-06-23 | |
| 21 | MVP 端到端验证 | ✅ | - | 2026-06-23 | |

### 阶段 6 - 增强路线图

| 任务 | 名称 | 状态 | Commit | 完成时间 | 备注 |
|---|---|---|---|---|---|
| P7 | 性能优化 | ⏸ | - | - | |
| P8 | OSS + CDN | ⏸ | - | - | |
| P9 | 监控 + 备份 | ⏸ | - | - | |
| P10 | 公众号导出 | ⏸ | - | - | |
| P11 | RSS / Sitemap | ⏸ | - | - | |
| P12 | PWA | ⏸ | - | - | |
| P13 | 国际化 | ⏸ | - | - | |

## 恢复指南（下次开会话用）

1. **查本文件**：看哪些任务已 `✅ 完成`，停在哪个 `🔄 进行中` / `⏸ 暂停`。
2. **查 git log**：`git log --oneline -20` 找到最新 commit。
3. **查计划文件**：`docs/superpowers/plans/2026-06-22-nuxt-mvp-full-plan.md` 找到当前任务的 TDD 步骤。
4. **环境验证**：`node -v && pnpm -v` 必须 ≥ 22.10 / 10.33；`pnpm install` 后跑 `pnpm dev` 确认可启动。
5. **恢复锚点**（如果用户贴了之前会话的 summary）：先读 summary，再读本文件，再决定下一步。
