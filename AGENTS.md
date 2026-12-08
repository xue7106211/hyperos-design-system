# AGENTS.md

本文件为 AI Agent 与协作者提供 **HyperOS Design System 文档站** 的工作指引。

## 项目是什么

这是一个 **移动端客户端组件库的设计系统文档网站**（非 Web 组件库本身）。

- **技术栈**：Fumadocs + Next.js App Router + MDX + Tailwind CSS 4 + TinaCMS（本地模式）
- **目标用户**：设计、文档、客户端工程（Android / iOS）
- **核心能力**：Guidelines 文档、Figma embed、Design Token 展示、图标库预览、文档配图页内画廊（Fancybox）、Compose / SwiftUI 静态代码参考、**设计资源中心**（`/resources`）、**Ask AI**（全站浮动问答，仅 OS4 文档）、**Token 绑定检查**（`/tools/token-check`，开发中）

客户端组件 **源码在独立仓库** 维护；本仓只负责规范传播与 Figma / Token / 图标资产连接。

## 必读约束

修改前请遵守以下边界（详见 [docs/technical-design.md](docs/technical-design.md)）：

| 要做 | 不要做 |
|------|--------|
| 在 MDX 中写文档、嵌 Figma、展示 Token / 图标 | 添加 Storybook 或 Web 可交互组件 demo |
| 用 `FigmaEmbed` / `FigmaPrototypeEmbed` 展示设计 | 引入 runnable React 组件库到文档页 |
| 用 `PlatformTabs` 展示 Android / iOS **静态**代码 | 在本仓实现 Compose / SwiftUI 组件运行时 |
| 编辑 `content/docs/`、`tokens/*.json`、`icons/` | 把工程设计文档写到 `content/docs/`（工程设计在 `docs/`） |
| 保持改动最小、符合现有 IA | 擅自重构 Fumadocs 脚手架或引入无关依赖 |

## 常用命令

包管理器：**npm**（`package-lock.json`；`.npmrc` 启用 `legacy-peer-deps`）

```bash
npm install          # 安装依赖（postinstall 依次跑 fumadocs-mdx 与 patch-package）
npm run dev          # TinaCMS + Next.js 开发（/admin → CMS 后台）；tina:dev 为同名别名
npm run build        # 本地全量构建（tinacms build + next build），改 tina schema 后必跑
npm run tina:build   # 只跑 tinacms build（刷新 tina/__generated__/）
npm run start        # 启动生产服务
npm run types:check  # MDX 生成 + TypeScript 检查
npm run icons:sync   # 扫描 icons/font → manifest + public/fonts
npm run tokens:import -- /path/to/OS4Token  # Figma Variables 导出 → tokens/*.{light,dark}.json

node --test "src/**/*.test.mjs"   # 运行仓库内单元测试（无 npm script；见下「单元测试」）
```

> `postinstall` 会用 **patch-package** 应用 `patches/` 下的补丁（当前只有 `next-themes+0.4.6.patch`）。不要手改 `node_modules`；要调整补丁请改源码后重新生成 `.patch` 并提交。

> **生产 Docker 构建只跑 `npx next build`**，不跑 `tinacms build`。部署详解见 [docs/deployment.md](docs/deployment.md)。

## Git 与发布（Agent 必读）

| 远程 | 角色 |
|------|------|
| **`gitlab`** | 主远程（开发 + CI） |
| `origin`（GitHub） | 镜像；push `main` / `staging` 时双端同步 |

| 分支 | 环境 | Agent 判断 |
|------|------|------------|
| **`main`** | 正式（`…-prod`，tag `prod-*`） | push main → 只保证 **prod 镜像构建**；**当前流水线不自动发正式**，需 Matrix 手动发 `prod-*` |
| **`staging`** | 测试（`…-staging`，tag `staging-*`） | 测环境要一致：必须 `main` merge 进 `staging` 再 push |

- 拉取只用 `git pull gitlab main`，不要双远程交叉 rebase
- push：`git push gitlab <branch>` + `git push origin <branch>`
- **不要**把「流水线运行完成」当成站点已更新；以 Matrix 实例 Tag / Running 为准
- 完整流程、MiFlow/Matrix 职责、卡点排查 → [docs/deployment.md](docs/deployment.md)

### Commit 邮箱（Agent 必读）

- **不要**改全局 / 仓库 `git config user.email`；提交时用单次覆盖：`git -c user.email="..." commit ...`
- **GitLab**（主远程）：`xueyifei1@xiaomi.com`
- **GitHub**：`allenxue.design@gmail.com`
- 本仓双端 push 时同一 commit 只能有一个 author → **默认用 GitLab 邮箱** `xueyifei1@xiaomi.com`

### Commit 信息（Agent 必读）

- **一律使用中文**撰写 commit message（说明「为什么」改，而非罗列文件）
- 推荐 Conventional Commits 前缀 + 中文主题，例如：
  - `feat: 补充站点元数据与 favicon / OG 图`
  - `fix: 修复首页开发服务器 500 错误`
  - `docs: 更新 AGENTS 中的 Git 约定`
  - `chore: 同步 tina/__generated__`
- 类型前缀（`feat` / `fix` / `docs` / `chore` / `refactor` / `test` 等）可保留英文；**主题与正文必须用中文**
- 不要写纯英文 commit（专有名词、路径、命令可保留英文）

### TinaCMS 后台

- 本地开发：运行 `npm run dev`（脚本已设置 `TINA_PUBLIC_IS_LOCAL=true`；Ask AI 另需 `.env.local` 中的 `MI_LLM_*`，见 `.env.example`）
- 访问 [http://localhost:3000/admin](http://localhost:3000/admin) 编辑 `content/docs/os4/`、`content/docs/os5/` 下的 MDX 规范
- **Visual Editing**：在 `/admin` 打开文档后，左侧表单会绑定页面 title / description / body；iframe 内点击字段即可编辑
- 正文可插入自定义 block：`FigmaEmbed`、`TokenTable`、`IconGallery`、`DosDonts`、`PlatformCodeBlock` 等
- 配置：`tina/config.ts` · collection 工厂与字段：`tina/schema/shared-fields.ts` · block 模板：`tina/schema/blocks.ts`
- Collections 按 **OS 版本**（`os4` / `os5`）× 站点分组（概览 / 通用设计 / 控件与组件 / … / 资源）展开；组件子目录使用 `**/*` glob 递归索引

### TinaCMS schema 变更（重要）

`tina/__generated__/` 是 `tinacms build` 的产物，**已提交到仓库**。生产 Docker 构建只跑 `npx next build`，直接读这份产物，不再重跑 tinacms build。

**改到以下文件时必须同步更新 `tina/__generated__/`**：

- `tina/config.ts`
- `tina/schema/**/*`

**同步方式**（二选一）：

```bash
npm run tina:build     # 只跑 tinacms build，最快
# 或
npm run dev            # dev server 会自动重新生成
```

然后 `git add tina/__generated__/` 一起提交。**忘记同步会导致 Matrix CI 类型检查失败或运行时行为异常**。

> **别提交 `client.ts` 的 cacheDir 噪音**：本地跑 `npm run build` / `tina:build` 时，`tinacms build` 会往 `tina/__generated__/client.ts` 注入本机绝对路径与时间戳（`cacheDir: '/Users/xxx/.../.cache/1786701903580'`）。仓库里的干净版本**不含** `cacheDir`。提交前检查该文件 diff，只有这一处变化时用 `git checkout tina/__generated__/client.ts` 还原。

只是新增 `content/docs/**` 下的 MDX 文档、改 UI 组件、动 Tailwind 等，不需要重新生成。

更换 `icons/font/**` 后须跑 `npm run icons:sync`，并将 `icons/manifest.json` 与 `public/fonts/` 一并提交（约定见 [icons/README.md](icons/README.md)）。

从 Figma Variables 重新导出 OS4 Token 后须跑 `npm run tokens:import -- /path/to/OS4Token`，并将 `tokens/*.{light,dark}.json` 一并提交。

### 文档配图（Agent 必读）

- **入库路径**：规范配图放 `public/media/{os}/{...}/`（如 `public/media/os4/components/containers/drawer/`），MDX 用 `/media/...` 引用
- **不要**写入 `public/uploads/`（gitignore，Tina 本地上传用）或 `public/docs/`（会与 `/docs/*` 路由冲突）
- MDX 中的 `![alt](src)` 由 `DocsImage` 接管：`rounded-none` + Fancybox 同页画廊（`DocFancybox` 包在 docs 页外层）
- 依赖：`@fancyapps/ui`（非商用 GPL；若正式商用需自行确认许可）

### 图标资产（Agent 必读）

- 源文件：`icons/font/*.ttf`；索引：`icons/manifest.json`；站点静态：`public/fonts/`
- 文档页：`/icons`（独立页 `<IconGallery variant="app" />`；无 docs 侧栏；与首页/资源共用 PillNav，页内为套件二级栏 + 搜索）
- 旧路径：`/docs/os4/resources/icons`、`/docs/os4/icons`、`/docs/os4/foundations/iconography`、`/docs/os4/general/icons` → `/icons`

## 容器化（Agent 必读）

- 生产镜像：根目录 `Dockerfile`；**只跑 `npx next build`**，读已提交的 `tina/__generated__/`
- 改 `tina/config.ts` / `tina/schema/**` 后必须同步 `tina/__generated__/` 再提交
- 用户问部署 / 环境不一致 / MiFlow·Matrix 时：读 [docs/deployment.md](docs/deployment.md)，不要在本文件展开长教程
- 用户要求「上正式」时：提醒 **push main ≠ 正式站已更新**；需 Matrix 发 `prod-*`（除非流水线已补「发布prod」）

## 目录结构

```text
content/docs/           # 网站对外 MDX 文档（Fumadocs 内容源）
  meta.json             # 根级：os4 / os5 版本 Tab
  os4/                  # HyperOS 4（当前默认内容）
    general/            # 通用设计标准
    components/         # 控件与组件（navigation / actions / inputs / containers / display）
    interaction/        # 人机交互标准
    best-practices/     # 设计模式（路径 slug 保持 best-practices）
    system/             # 系统特性与能力标准
    multi-device/        # 多端设备标准
    resources/          # 资源总览（不在侧栏一级；图标库已迁至 /icons）
  os5/                  # HyperOS 5（占位，侧栏禁用跳转；结构同 os4）
docs/                   # 工程设计文档（见 docs/index.md）
  index.md
  deployment.md
  technical-design.md
  information-architecture.md
  sidebar-ia.md
  roadmap.md
  maintainers.md
  design-references/     # 参考站点截图（typotab.com、aiforui.dev；仅供比对，非对外）
  research/             # 调研笔记（aiforui.dev → /resources；typotab.com → Landing typotab）
  superpowers/          # Agent 历史设计 / 实现计划记录（specs、plans；非对外，非当前实现依据）
tokens/                 # Design Tokens（reference|semantic|component × light|dark）
  figma/                # Token 绑定检查用的 Figma 库快照（离线导出，已提交；与上面 OS4 JSON 不是同一份数据）
icons/                  # HyperOS Symbols 可变字体 + manifest（IconGallery；见 icons/README.md）
  font/
  manifest.json
scripts/                # 仓库脚本（generate-icon-manifest.mjs、import-os4-tokens.mjs）
  token-check/          # Token 库快照导出 / 合并 / 校验（*.figma.js 在 Figma 内运行，*.mjs 在本地 Node 运行）
patches/                # patch-package 补丁（next-themes+0.4.6.patch；postinstall 自动应用）
tina/
  config.ts             # TinaCMS schema 入口（只 import createDocsCollection）
  schema/
    shared-fields.ts    # createDocsCollection 工厂 + frontmatter / body 字段（改 collection 结构动这里）
    blocks.ts           # 7 个正文 block 模板（StatusBadge / FigmaEmbed / FigmaPrototypeEmbed / TokenTable / IconGallery / DosDonts / PlatformCodeBlock）
  database.ts           # 本地 filesystem datalayer
  tina-lock.json        # tinacms 依赖/schema 锁（产物，已提交）
  __generated__/        # tinacms build 产物（**已提交仓库**，供生产 next build 使用）
.env.example            # TinaCMS + Ask AI（MI_LLM_*）+ Token 绑定检查（FIGMA_ACCESS_TOKEN 等）模板；线上见 docs/deployment.md
components.json         # shadcn / AI Elements 注册表配置（Ask AI UI）
public/
  logo/                 # HyperOS Logo 静态资源
  home/                 # Landing 页静态图
  fonts/                # 图标 web 字体（icons:sync 产物）
  icons/                # 图标清单（icons:sync 产物，含 manifest.json）
  media/                # 规范配图（已提交；MDX 用 /media/...）
  resources/            # /resources 页卡片配图（已提交）
  admin/                # TinaCMS 后台静态产物（tinacms build 生成；gitignore）
  uploads/              # TinaCMS 媒体上传（本地模式；gitignore）
src/
  app/                  # Next.js 路由（docs、icons、resources、tools、admin、api/tina|search|chat|token-check、llms、og、robots；根级 error / not-found）
    icons/              # /icons HyperOS Symbols 独立页（PillNav + 页内套件二级栏；无 docs 侧栏）
    resources/          # 设计资源中心（独立 hub，非 docs 侧栏）
    tools/              # 工具页外壳（PillNav）+ tools.css / arc-theme.css；当前只有 token-check/
  components/
    ai/                 # Ask AI（AiAssistant 门闩 + search 浮动面板）
    ai-elements/        # AI Elements（conversation / message / prompt / tool）
    ui/                 # shadcn 基础组件（仅服务于 Ask AI 等站点 chrome，非文档 Web demo）
    arc/                # Arc 组件源码（手动拷入并本地化；仅工具页使用）
    token-check/        # /tools/token-check 页面 UI（报告、问题清单、导出）
    docs/               # DocsVersionSwitcher、FigmaJumpButton、DocMeta、DocsDesignCodePilot、DocsModeSwitch、HiddenNavSidebar、HiddenSidebarSections
    easter-egg/         # 全站彩蛋（根布局挂载；短时连点打开签名浮层）
    home/               # Landing：PillNav + typotab（TypoHero / TypoDesignLanguage / TypoValueProp / TypoRecentUpdates / TypoFaq 等）；资源页共用 PillNav
    resources/          # /resources：Hero、Catalog、CodexNav、FeatureCard、Tools、Topics、MatrixRain 等
    mdx/                # 自定义 MDX（含 DocsImage、DocFancybox、SpecImageGrid、IconGallery 等）
    tina/               # Tina Visual Editing（useTina + TinaMarkdown）
    BackToTop.tsx       # 「返回顶部」（首页不挂；/resources 经 ResourcesBackToTop 使用）
    SkipLink.tsx        # 「跳到正文」（文档页 #nd-page，其余 #main；根布局挂载）
    HyperOSLogo.tsx     # 站点 Logo（light / dark）
  lib/                  # source、layout、shared、resources、icons、recent-docs、docs-version-tabs、hidden-nav-pages、hidden-sidebar-sections、git-file-mtime、tina-docs*、ai/、token-check/、cn、utils（shadcn）等
source.config.ts        # MDX frontmatter Zod schema
next.config.mjs         # Next.js + fumadocs-mdx；/docs 重定向与旧路径兼容
proxy.ts                # Markdown 内容协商（.md / Accept 重写）
Dockerfile              # 生产镜像（deps → builder → runner；MiFlow 构建；builder 保留 .git）
.npmrc                  # legacy-peer-deps（TinaCMS 依赖兼容）
AGENTS.md               # 本文件（Agent 指引；部署细节见 docs/deployment.md）
DESIGN.md               # 文档站自身的视觉与交互约定（站点 chrome，不是 HyperOS 业务规范）
CLAUDE.md               # 指向本文件
package-lock.json       # npm 锁文件
```

**生成目录**：
- `.source/`（`fumadocs-mdx` 生成）、`.next/`（Next.js 构建缓存）— gitignore，勿手改
- `tina/__generated__/`（`tinacms build` 生成）— **已提交仓库**，改 `tina/config.ts` 或 `tina/schema/**` 后需一并更新（详见上面「TinaCMS schema 变更」节）；子目录 `.cache/` 仍 gitignore
- `icons/manifest.json` 与 `public/fonts/`（`icons:sync` 生成）— **已提交仓库**，改 `icons/font/**` 后需一并更新
- `tokens/*.{light,dark}.json`（`tokens:import` 生成/更新）— **已提交仓库**，改 Token 真源后需一并更新
- `tokens/figma/*.json`（Figma 内运行 `scripts/token-check/*.figma.js` 离线导出）— **已提交仓库**，刷新后跑 `node scripts/token-check/verify-snapshot.mjs`

**注意**：`docs/` ≠ `content/docs/`。前者是仓库内设计说明，后者是站点页面内容。

## 信息架构

站点导航由 `content/docs/**/meta.json` 控制。根级 `content/docs/meta.json` 注册 **OS 版本**（`os4` / `os5`）；各版本下为：

各版本内一级目录：

```text
通用设计标准 → 控件与组件 → 人机交互标准 → 设计模式 → 系统特性与能力标准 → 多端设备标准
```

（路径：`general` / `components` / `interaction` / `best-practices` / `system` / `multi-device`）

`content/docs/{os}/resources/` 为资源总览（不进入 docs 侧栏一级）。**HyperOS 图标库**在独立页 [`/icons`](/icons)（无 docs 侧栏；与首页/资源共用 PillNav；套件切换为页内二级导航）；入口在 [设计资源中心](/resources) 与文档内链。

- **默认入口**：`/docs` → `/docs/os4/components/navigation/top-app-bar`（`next.config.mjs` 临时重定向；对应 `src/lib/shared.ts` 的 `docsEntryRoute`）。OS4 内容还少，先落到标题栏页；内容补齐后改回 `/docs/os4`，并同步 README、`docs/information-architecture.md`、`docs/technical-design.md` 里的同一说明
- **版本切换**：侧边栏 `DocsVersionSwitcher`（`src/components/docs/`）；配置见 `src/lib/shared.ts`（`docsVersions`）与 `src/lib/docs-version-tabs.ts`
- **旧路径兼容**：`/docs/foundations/...` 等永久重定向到新 IA（见 `next.config.mjs`）
- **OS5**：侧栏可见但禁用；`/docs/os5` 暂重定向到 OS4 标题栏页，`/docs/os5/*` 重定向到 OS4 同路径页，待内容发布后移除
- **OS4 暂不开放的侧栏入口**：人机交互标准、设计模式、系统特性与能力标准、多端设备标准 4 个一级目录仍在 `content/docs/os4/meta.json` 和正文里，渲染侧栏和上一页/下一页时跳过（`src/lib/hidden-sidebar-sections.ts` + `src/components/docs/HiddenSidebarSections.tsx`），直接打开 URL 仍可达。通用设计标准下的布局、动效、文案指南、包容性设计用 `general/meta.json` 里的 `!layout` 等写法排除
- **设计资源中心**：`/resources`（Landing `PillNav`「设计资源」；当前页短圆角底线选中态）；独立 hub，内容数据在 `src/lib/resources.ts`，组件在 `src/components/resources/`；Catalog（`#catalog`）设计类条目多数跳转页内锚点（`#components` / `#design-tools` / `#design-token` / `#fonts` / `#brand`），**Icon** 直达 [`/icons`](/icons)；右侧 Codex 导航见 `ResourcesCodexNav` + `resourcesPageAnchors`；「返回顶部」仅挂在 `/resources`（首页不挂，避免与 Ask AI 右下角入口重叠）
- **设计模式**（侧栏名；路径 `best-practices/`）：总览 + 二级占位页（页面模式 / 加载与刷新 / 下载 / 状态提示 / 启动 / 引导 / 资源选择 / 系统分享 / 自升级 / 系统能力衔接 / 数据图表化）；OS5 同步占位
- **多端设备标准**（路径 `multi-device/`）：总览 + 二级占位页（设备特性发挥 / 设备互通与跨设备协同 / 应用最佳实践）；OS5 同步占位
- **隐藏页**（只靠正文链接到达，不进 `meta.json`）：`components/containers/dialog-vs-drawer`（弹窗与抽屉辨析）登记在 `src/lib/hidden-nav-pages.ts`，打开时连同搜索框、版本切换器一起隐藏侧栏（`HiddenNavSidebar`）；`components/navigation/segmented-button-vs-tabs` 同样不进 `meta.json`，但**未登记**，侧栏外壳照常显示
- **工具页**：`/tools/token-check`（入口在 `/resources` 设计工具区；共用 PillNav，无 docs 侧栏）

新增页面时 **必须**：

1. 在对应 OS 版本目录（如 `content/docs/os4/...`）创建 `.mdx` 文件
2. 更新同级或父级 `meta.json` 的 `pages` 数组
3. 运行 `npm run build` 验证无 404 / MDX 错误

完整 IA 见 [docs/information-architecture.md](docs/information-architecture.md)。

## 新增组件文档页

参考模板：[content/docs/os4/components/actions/button.mdx](content/docs/os4/components/actions/button.mdx)

推荐页面结构：

1. frontmatter（`title`、`description`、`status`、`platforms`、`tokenGroups`、`maintainer` 等）
2. `<StatusBadge />` + 简介
3. `<FigmaEmbed fileKey="..." nodeId="..." />`（Dev Mode 标注：加 `mode="dev"`）
4. （可选）`<FigmaPrototypeEmbed />` 用于移动端交互演示
5. `<TokenTable groups={[...]} />`
6. `<PlatformTabs>` + `<PlatformTab platform="android|ios">` 静态代码
7. `<DosDonts />` 用法说明

文档页顶栏（标题 / 描述下方操作区）由布局自动展示 **更新时间**（该 MDX 的 git 最后提交日）与 **维护人**（frontmatter；缺省「HyperOS 设计系统团队」）。有 `maintainerOpenId` 时可点击维护人，经飞书 AppLink 打开单聊。

### Frontmatter 字段

定义于 [source.config.ts](source.config.ts)：

- `status`: `stable` | `beta` | `deprecated`
- `platforms`: `android` | `ios` | `pad`
- `figmaFileKey`, `figmaNodeId`, `figmaPrototypeUrl`
- `tokenGroups`: TokenTable 过滤前缀，如 `["semantic.fill", "component.navigation"]`
- `maintainer`: 维护人显示名（可选）
- `maintainerOpenId`: 飞书 `open_id`（`ou_` 前缀；可选，有值则可点开会话）

### Design / Code 双模页（Agent 必读）

Design 页旁若存在同名 `*-code.mdx`（**故意不进 `meta.json`**），`src/app/docs/[[...slug]]/page.tsx` 会把它当作 Code 面板。当前已接上的是「抽屉浮窗」`drawer-code.mdx`、「标题栏」`top-app-bar-code.mdx`、「按钮」`button-code.mdx`、「弹窗」`dialog-code.mdx`、「搜索栏」`search-bar-code.mdx`、「菜单」`menu-code.mdx`、「行动操作按钮」`floating-action-button-code.mdx`、「信息提示条」`noticebar-code.mdx`、「开关」`switch-code.mdx`、「索引条」`index-bar-code.mdx`、「列表」`list-code.mdx`、「时间/日期选择器」`date-time-picker-code.mdx`、「新事件提示」`badge-code.mdx`、「导航栏」`bottom-navigation-code.mdx`、「工具栏」`bottom-toolbar-code.mdx`、「标签栏」`tabs-code.mdx`、「分段控制按钮」`segmented-button-code.mdx`、「侧边导航栏」`side-navigation-code.mdx`、「设备连接弹窗」`proximity-pairing-code.mdx` 和「滑动选择器」`slider-code.mdx`。

- 判定是命名约定，不是全站默认；没有伴生文件的页面不会出现切换
- 直达 `*-code` URL 仍渲染那一份正文本身，不套 Design 页的切换
- Code 模式 TOC 由 `CodeModeTocPortal` portal 挂到 `#nd-toc`，**不得改写 Design 原生 TOC 的 DOM**（会破坏 Fumadocs scroll-spy）；改 docs 页布局 / TOC 或升 Fumadocs 后需回归
- 机制、已知限制与推广路径 → [docs/technical-design.md](docs/technical-design.md) §5.4

## 自定义 MDX 组件

注册入口：[src/components/mdx/index.tsx](src/components/mdx/index.tsx)

| 组件 | 用途 |
|------|------|
| `DocsImage` | 覆盖 MDX `img`：`rounded-none` + Fancybox 同页画廊触发器 |
| `DocFancybox` | 文档页外层容器（`Fancybox.bind`；配置见 `DocFancybox.tsx`） |
| `SpecImageGrid` | 多张规范配图的响应式并排网格；图片仍接入 Fancybox |
| `InlineTOC` | 文内目录（Fumadocs InlineTOC 包装） |
| `FigmaEmbed` | Figma 设计稿 iframe（`embed-host=hyperos-ds`；可选 `mode="dev"` 查看 Dev Mode 标注） |
| `FigmaPrototypeEmbed` | Figma 原型 iframe |
| `TokenTable` | 从 `tokens/*.{light,dark}.json` 按 group 渲染；支持 Light / Dark 切换 |
| `IconGallery` | 图标库预览（独立页 `/icons` 用 `variant="app"`；文档 / Tina 内嵌默认 `embed`） |
| `PlatformTabs` / `PlatformTab` | Android / iOS 代码 Tab（Client Component） |
| `PlatformCodeBlock` | Tina CMS 友好的平台代码 block（扁平 android/ios 字段） |
| `StatusBadge` | stable / beta / deprecated 标签 |
| `DosDonts` | Do / Don't 双栏 |

新增 MDX 组件时：在 `src/components/mdx/` 实现并在 `index.tsx` 注册；Server / Client 边界与现有组件保持一致。`DocFancybox` 挂在 docs 页布局（`src/app/docs/[[...slug]]/page.tsx`），不必写入 MDX。

## Design Tokens

- 格式：W3C DTCG 风格 JSON；**按层 × 模式** 存放：
  - `tokens/reference.{light,dark}.json` — 色板与基础数值
  - `tokens/semantic.{light,dark}.json` — 语义色 / 间距 / 圆角
  - `tokens/component.{light,dark}.json` — 组件级 Token
- 命名：保留 Figma / MIUIX 原名（`miuix_*`，展示时不加层/分组前缀）；`TokenTable` 的 `groups`（如 `semantic.bg`）仅作筛选
- 解析逻辑：[src/components/mdx/token-utils.ts](src/components/mdx/token-utils.ts)
- 重新导入：`npm run tokens:import -- /path/to/OS4Token`（见 [scripts/import-os4-tokens.mjs](scripts/import-os4-tokens.mjs)）
- Typography 尚未入库；后续导出后补充
- 后续计划：Tokens Studio → GitHub PR → 自动更新（Phase 3，尚未接入）

不要硬编码色值到 MDX；文档中优先引用 Token 名或通过 `TokenTable` 展示。

## 主题与品牌

- 视觉与交互约定汇总在 [DESIGN.md](DESIGN.md)（各页面外壳的配色、字号、动效、组件归属）；改站点 UI 前先读
- 文档站 UI：Fumadocs 默认 `neutral.css` 主题（`src/app/global.css` 未覆盖 `--color-fd-*` 品牌色）
- 排版与布局：`global.css` 中紧凑 typography、sidebar 贴左 + 内容居中 grid
- Logo：`src/components/HyperOSLogo.tsx` + `public/logo/`
- 业务 Design Token：`tokens/*.{light,dark}.json`（HyperOS OS4；与文档站 chrome 分离）
- 站点名、版本与 nav：[src/lib/shared.ts](src/lib/shared.ts)（`docsVersions`、`defaultDocsRoute`、`defaultFigmaUrl`）、[src/lib/layout.shared.tsx](src/lib/layout.shared.tsx)
- 文档页操作栏「跳转 Figma」：[src/components/docs/FigmaJumpButton.tsx](src/components/docs/FigmaJumpButton.tsx)（优先页级 `figmaFileKey` / `figmaPrototypeUrl`，否则 `defaultFigmaUrl`）
- 文档页元信息（更新时间 / 维护人）：[src/components/docs/DocMeta.tsx](src/components/docs/DocMeta.tsx)；更新时间见 [src/lib/git-file-mtime.ts](src/lib/git-file-mtime.ts)

文档站 chrome token 与业务 Design Token **不要混用**。

## 搜索与 AI 导出

- 全文搜索：Orama（[src/app/api/search/route.ts](src/app/api/search/route.ts)）+ 中文 tokenizer（[src/lib/search-tokenizer.ts](src/lib/search-tokenizer.ts)）；OS5 发布前仅索引 OS4
- LLM 导出：`/llms.txt`（索引）、`/llms-full.txt`（全文）、`/llms.mdx/docs/*`（单页 Markdown）
- **Ask AI**（全站右下角浮动；`/admin` 隐藏）：根布局挂载 `AiAssistant`；UI 为 AI Elements + shadcn（`src/components/ai/`、`ai-elements/`、`ui/`）；打开后面板取代入口按钮（Motion 进出场）；`POST /api/chat` + `@ai-sdk/anthropic` 对接小米内网网关；检索 tool 对模型暴露为 `search`（实现 `searchDocs`，Orama，仅 OS4）。服务端 env：`MI_LLM_BASE_URL` / `MI_LLM_API_KEY` / `MI_LLM_MODEL`，可选 `AI_CHAT_ENABLED=false` 关闭。线上在 Matrix 部署空间 **右上角「编辑」→ 主容器「环境变量」** 注入后发布（滚动升级；不是「设置 → 变量配置」）；细节见 [docs/deployment.md](docs/deployment.md)「Ask AI 环境变量」；历史规格 [docs/superpowers/specs/2026-08-11-ai-assistant-design.md](docs/superpowers/specs/2026-08-11-ai-assistant-design.md)。**勿**把 shadcn 组件当文档页 Web 可交互 demo。首页不挂「返回顶部」；`/resources` 仍可有返回顶部，注意与 Ask AI 同角共存。

## Token 绑定检查（开发中，Agent 必读）

- 工具页 `/tools/token-check` + `POST /api/token-check`（检查）+ `GET /api/token-check/preview`（准确性发现的点位配图：整屏 2x 渲染，服务端按设计稿版本缓存 1 小时，页面上按 `finding.preview` 坐标裁剪）；规格见 [docs/superpowers/specs/2026-11-09-figma-token-check-design.md](docs/superpowers/specs/2026-11-09-figma-token-check-design.md)
- 引擎为纯函数：`src/lib/token-check/`（类型 `types.ts`；排除 `classify.ts`；整页 / Section 画板识别 `boards.ts`；属性 `properties.ts`；准确性检查注册在 `checks/index.ts`；值匹配候选 `nearest.ts`）；UI 在 `src/components/token-check/`
- 服务端 env：`FIGMA_ACCESS_TOKEN`（必填）、`TOKEN_CHECK_KIT_FILE_KEYS`、`TOKEN_CHECK_ENABLED`；缺 Token 或设为 `false` 时 API 返回 503 `not-configured`（线上注入方式见 [docs/deployment.md](docs/deployment.md)「Token 绑定检查环境变量」）
- Token 库快照 `tokens/figma/hyperos-design-token.snapshot.json` 由 Figma MCP 离线导出（Org 计划无 Variables REST），刷新见 `scripts/token-check/export-library-snapshot.figma.js`，提交前跑 `node scripts/token-check/verify-snapshot.mjs`；旧版 Kit 变量清单 `tokens/figma/miuix-kit-legacy-variables.json`（刷新见 `scripts/token-check/export-legacy-kit-variables.figma.js`）；两份快照与 `tokens/*.{light,dark}.json`（OS4，TokenTable 用）是不同数据，不要混用
- 测试：`node --test "src/**/*.test.mjs"` 已包含 `src/lib/token-check/*.test.mjs`
- 开发期演示数据：`/tools/token-check?demo=1`（生产构建不加载）
- 复核状态（有意保留）只存在浏览器 localStorage（`tc-waivers:v1`），口径在 `src/lib/token-check/review-state.ts`；有意保留会改变覆盖率分母，必须在附录和导出里公开列出
- **UI 组件约定**：工具页控件统一用 Arc 免费组件源码（`src/components/arc/`，来源 https://uiarc.dev ，手动拷入而非 CLI 安装）。规则：
  1. 不新增直接依赖：Arc 里的 `@radix-ui/react-*` 一律改成从已有的 `radix-ui` 包导入；只用已有的 `motion`、`lucide-react`
  2. 不引入 Arc 的 `foundation.css`（它在 `:root` 定义 `--background` 等，会覆盖 shadcn 变量）；变量映射在 `src/app/tools/arc-theme.css`，只作用于 `.tc-arc` 容器和 Tooltip 浮层 `.arc-layer`
  3. 同一种控件只用一套：工具页用 Arc，Ask AI 继续用 shadcn（`src/components/ui/`），文档站 chrome 用 Fumadocs；不要在工具页再手写按钮、输入框、分段控件、折叠面板等样式。例外：页底「校对说明」小字里的文字链接（「撤销」「全部撤销」「再显示 N 条」）用 `tools.css` 的 `.tc-fine-link`，因为 Arc Button 在 12px 段落里太重；不要把它扩展到正文或其他区块
  4. 新增 Arc 组件前先确认没有已有组件能覆盖；拷入后的本地化改动（中文文案、Accordion 支持富标题与受控展开、Hover Card 的 `clickToOpen` 开关、`alignTo` 定位（宽屏放在列表右外侧，窄屏贴列表左边缘）、`hoverArea` 整行热区与 `.arc-layer` 类名）直接改在 `src/components/arc/` 里

## Figma 集成

- Embed API：https://developers.figma.com/docs/embeds/embed-figma-file/
- 无 `fileKey` 时组件显示占位提示（预期行为）
- 配置说明页：暂挂 [设计模式](content/docs/os4/best-practices/index.mdx)（原 `resources/figma-library` 已重定向）
- Code Connect（Dev Mode）尚未在本仓实现，计划在 Phase 3 试点

## 代码风格

- TypeScript strict mode
- 使用 `@/` 路径别名（映射 `src/`）
- MDX 内容默认 **中文**；URL 不硬编码 locale 前缀
- 遵循现有 Fumadocs 约定，不引入与文档站无关的抽象层
- 注释仅解释非显而易见的业务或集成逻辑
- 飞书等导出的 `**标签：**正文` 在 CommonMark 下加粗常失效；应写成 `**标签**：正文`（冒号在加粗外）

## 单元测试

仓库有少量纯逻辑单测，用 **Node 内置 test runner**（`node:test` + `node:assert`），**没有** `npm test` script、也没引入 Jest / Vitest。

```bash
node --test "src/**/*.test.mjs"   # 全部（当前 60 suites / 201 tests）
node --test src/lib/ai/search-docs.test.mjs   # 单个文件
```

| 测试 | 覆盖 |
|------|------|
| `src/lib/ai/search-docs.test.mjs` | Ask AI 检索层：查询归一化、OS4 过滤、「无结果」与「检索故障」区分 |
| `src/lib/ai/document-sources.test.mjs` | Ask AI 回答来源：优先正文 Markdown 引用，否则回退到已完成的 search 结果 |
| `src/lib/icon-query.test.mjs` | 图标查询、Unicode / 色彩格式化与字形预览布局计算 |
| `src/lib/git-file-mtime.test.mjs` | 文档「更新时间」：一次 `git log` 解析出各文件最后提交时间 |
| `src/components/easter-egg/rapid-click.test.mjs` | 彩蛋连点判定 `recordRapidClick` |
| `src/lib/token-check/*.test.mjs`（13 个文件） | Token 绑定检查：链接解析、画板识别、排除规则、属性提取、引擎、准确性检查与归并、点位配图、按修复归并、值匹配、复核状态、Markdown 导出、API 服务层 |

约定：只给**不依赖 React 渲染 / Next 运行时**的纯函数写 `.test.mjs`（与被测文件同目录）。组件行为不做单测，靠 `npm run build` + 人工验收。

## 验证清单

提交改动前：

- [ ] `npm run build` 成功（含 `tinacms build`）
- [ ] 若改了带 `.test.mjs` 的纯逻辑文件（Ask AI 检索、图标查询、文档更新时间、Token 绑定检查、彩蛋连点等），`node --test "src/**/*.test.mjs"` 全绿
- [ ] 新页面已在 `meta.json` 注册
- [ ] 未破坏 `docs/` 工程设计文档
- [ ] 未添加 Storybook / Web 组件 playground
- [ ] Figma embed 使用占位或有效 `fileKey`
- [ ] 若改了 `tina/config.ts` 或 `tina/schema/**`，`tina/__generated__/` 已同步更新并 `git add`
- [ ] 若改了 `icons/font/**`，已跑 `icons:sync` 并提交 `icons/manifest.json` 与 `public/fonts/`
- [ ] 若改了 Token 真源导出，已跑 `tokens:import` 并提交 `tokens/*.{light,dark}.json`
- [ ] 若新增规范配图，已放入 `public/media/`（勿用 `uploads/` / `public/docs/`）并随 MDX 一并提交
- [ ] 上测环境：`main` → `staging` 已 merge 并 push；Matrix staging 实例 Tag 已更新
- [ ] 上正式：`main` 已 push 且 prod 镜像已构建；**Matrix `…-prod` 已发对应 `prod-*`**（勿仅凭流水线绿判断）

## 路线图（Agent 勿提前实现）

以下属于后续 Phase，除非用户明确要求，否则不要主动实现：

- **Phase 2（进行中）**：TinaCMS `/admin` 已接入本地模式；待补 TinaCloud / 自托管鉴权与生产 Git 同步
- **Phase 3**：Tokens Studio + Style Dictionary CI、Figma Code Connect

当前状态见 [docs/roadmap.md](docs/roadmap.md)。

## 相关文档

- [README.md](README.md) — 快速上手
- [DESIGN.md](DESIGN.md) — 文档站自身的视觉与交互约定
- [CLAUDE.md](CLAUDE.md) — Claude 入口（指向本文件）
- [docs/index.md](docs/index.md) — 工程设计文档索引
- [docs/deployment.md](docs/deployment.md) — MiFlow / Matrix 部署、Ask AI 与 Token 绑定检查环境变量、卡点
- [docs/technical-design.md](docs/technical-design.md) — 技术方案
- [docs/information-architecture.md](docs/information-architecture.md) — 站点 IA
- [docs/sidebar-ia.md](docs/sidebar-ia.md) — 侧栏目录对照（全景图）
- [docs/roadmap.md](docs/roadmap.md) — 实施进度
- [docs/maintainers.md](docs/maintainers.md) — 维护人飞书 open_id 备忘
- [docs/superpowers/](docs/superpowers/) — Agent 历史设计 / 实现计划记录（非对外；路径和待办不作为当前实现依据）
- [icons/README.md](icons/README.md) — 图标字体入库与 sync 约定
- [Fumadocs 官方文档](https://www.fumadocs.dev)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
