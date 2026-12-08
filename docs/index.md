# HyperOS Design System — 工程设计文档索引

本目录存放 **仓库内的设计与规划文档**（非网站对外内容）。网站 MDX 内容见 [`content/docs/`](../content/docs/)。

## 按任务选读

| 任务 | 阅读 |
|------|------|
| 快速上手、本地运行 | [README.md](../README.md) |
| Agent / 协作者约定 | [AGENTS.md](../AGENTS.md)（[CLAUDE.md](../CLAUDE.md) 同指向） |
| 改站点 UI（配色、字号、动效、组件归属） | [DESIGN.md](../DESIGN.md) |
| CMS 后台录入规范 | `npm run dev` → [http://localhost:3000/admin](http://localhost:3000/admin) |
| 设计资源中心 `/resources` | Landing PillNav「设计资源」· 数据 `src/lib/resources.ts`（含 `resourcesPageAnchors`）· 组件 `src/components/resources/`（含 Codex / Catalog / FeatureCard）· 适配笔记 [research/aiforui.dev/ADAPTATION.md](./research/aiforui.dev/ADAPTATION.md) |
| 容器化 / MiFlow / Matrix 部署 | [deployment.md](./deployment.md) · 根目录 `Dockerfile` |
| 技术选型与架构边界 | [technical-design.md](./technical-design.md) |
| 站点目录与路由规划 | [information-architecture.md](./information-architecture.md) |
| 侧栏目录对照（全景图） | [sidebar-ia.md](./sidebar-ia.md) |
| 实施进度与后续 Phase | [roadmap.md](./roadmap.md) |
| Ask AI 文档问答 | 根布局浮动入口 · `POST /api/chat` · env `MI_LLM_*`（本地 `.env.local`；线上 Matrix **编辑 → 主容器环境变量**，见 [deployment.md](./deployment.md)）· 历史规格 [superpowers/specs/2026-08-11-ai-assistant-design.md](./superpowers/specs/2026-08-11-ai-assistant-design.md) |
| Figma Token 绑定检查 `/tools/token-check`（开发中） | `POST /api/token-check` · 引擎 `src/lib/token-check/` · UI `src/components/token-check/` + Arc（`src/components/arc/`）· env `FIGMA_ACCESS_TOKEN`（见 [deployment.md](./deployment.md)）· 规格 [superpowers/specs/2026-11-09-figma-token-check-design.md](./superpowers/specs/2026-11-09-figma-token-check-design.md) · 约定见 [AGENTS.md](../AGENTS.md)「Token 绑定检查」 |
| 设计模式（原最佳实践） | 侧栏「设计模式」· 路径 `content/docs/os4/best-practices/` · 对照 [sidebar-ia.md](./sidebar-ia.md) |
| 文档页 Design / Code 双模 | 同目录 `{页面}-code.mdx` 即开启：抽屉浮窗 `drawer-code.mdx`、标题栏 `top-app-bar-code.mdx`、按钮 `button-code.mdx`、弹窗 `dialog-code.mdx`、搜索栏 `search-bar-code.mdx`、菜单 `menu-code.mdx`、行动操作按钮 `floating-action-button-code.mdx`、信息提示条 `noticebar-code.mdx`、开关 `switch-code.mdx`、索引条 `index-bar-code.mdx`、列表 `list-code.mdx`、时间/日期选择器 `date-time-picker-code.mdx`、新事件提示 `badge-code.mdx`、导航栏 `bottom-navigation-code.mdx`、工具栏 `bottom-toolbar-code.mdx`、标签栏 `tabs-code.mdx`、分段控制按钮 `segmented-button-code.mdx`、侧边导航栏 `side-navigation-code.mdx`、设备连接弹窗 `proximity-pairing-code.mdx`、滑动选择器 `slider-code.mdx`（均不进侧栏）· `src/components/docs/DocsDesignCodePilot.tsx` · 机制见 [technical-design.md §5.4](./technical-design.md) |
| 维护人飞书 open_id | [maintainers.md](./maintainers.md) |
| 图标字体入库 / sync | [icons/README.md](../icons/README.md) · `npm run icons:sync` |
| Design Token 导入 | `npm run tokens:import -- /path/to/OS4Token` |
| 规范配图入库 | `public/media/...` + MDX `/media/...`（Fancybox；见 AGENTS「文档配图」） |
| 单元测试（纯逻辑） | `node --test "src/**/*.test.mjs"`（无 `npm test` script；当前 40 suites / 140 tests；覆盖 Ask AI 检索、回答来源、图标查询 / 预览计算、文档更新时间、Token 绑定检查与彩蛋连点；约定见 [AGENTS.md](../AGENTS.md)「单元测试」） |
| 依赖补丁 | `patches/next-themes+0.4.6.patch`；`npm install` 的 `postinstall` 经 **patch-package** 自动应用，勿手改 `node_modules` |
| 参考站点截图（比对用） | [design-references/](./design-references/)（typotab.com、aiforui.dev；非对外） |
| Agent 历史设计 / 实现计划记录 | [superpowers/](./superpowers/)（`specs/`、`plans/`；非对外。文首标「已失效」或「已执行完毕」的计划不要再执行） |

## 文档目录

| 文档 | 说明 |
|------|------|
| [deployment.md](./deployment.md) | MiFlow / Matrix：平台职责、分支环境、发布步骤、Ask AI 与 Token 绑定检查环境变量、卡点排查 |
| [technical-design.md](./technical-design.md) | 架构、选型、内容模型、Figma / Token / 图标集成 |
| [information-architecture.md](./information-architecture.md) | Sidebar 结构、页面类型、MVP 页面集 |
| [sidebar-ia.md](./sidebar-ia.md) | 设计系统全景图侧栏对照（已落地） |
| [roadmap.md](./roadmap.md) | Phase 进度与后续计划 |
| [maintainers.md](./maintainers.md) | 文档页 `maintainerOpenId` 备忘 |
| [icons/README.md](../icons/README.md) | 图标字体入库与 `icons:sync` 约定 |
| [research/aiforui.dev/](./research/aiforui.dev/) | `/resources` 调研与视觉适配笔记（页面拓扑 / 行为 / Token / 组件 spec；非对外） |
| [research/typotab.com/](./research/typotab.com/) | Landing typotab 区块调研（页面拓扑 / 动效 / 行为 / 组件 spec；非对外） |
| [design-references/](./design-references/) | 参考站点整页与局部截图（typotab.com、aiforui.dev；仅供比对，非对外） |
| [superpowers/](./superpowers/) | Agent 历史设计 / 实现计划记录（如彩蛋、Ask AI specs / plans；非对外，路径和待办不作为当前实现依据） |

## 路径对照

| 路径 | 用途 |
|------|------|
| `docs/` | 工程设计文档（本目录） |
| `content/docs/` | Fumadocs 网站 MDX（根级 `meta.json` 注册 `os4` / `os5`） |
| `content/docs/os4/` | HyperOS 4 规范（默认；一级：`general` / `components` / `interaction` / `best-practices`（侧栏名「设计模式」） / `system` / `multi-device`） |
| `content/docs/os4/best-practices/` | 设计模式：总览 + 二级占位（页面模式、加载与刷新、下载、状态提示、启动、引导、资源选择、系统分享、自升级、系统能力衔接、数据图表化） |
| `content/docs/os4/multi-device/` | 多端设备标准：总览 + 二级占位（设备特性发挥、设备互通 / 跨设备协同、应用最佳实践） |
| `content/docs/os4/resources/` | 资源总览（不在侧栏一级；图标库入口 `/icons`） |
| `src/app/icons/` | HyperOS 图标库独立页（`<IconGallery variant="app" />`；无 docs 侧栏；共用 PillNav） |
| `content/docs/os5/` | HyperOS 5 占位（侧栏可见，内容未发布） |
| `src/app/resources/` | 设计资源中心路由（`/resources`；独立 hub，非 docs 侧栏） |
| `src/components/resources/` | `/resources`：Hero、Catalog、CodexNav、FeatureCard、Tools、Topics、MatrixRain 等 |
| `src/lib/resources.ts` | `/resources` 文案、Catalog、专题、`resourcesSectionIds` / `resourcesPageAnchors` |
| `public/resources/` | `/resources` 卡片配图（已提交） |
| `icons/` | HyperOS Symbols 可变字体 + `manifest.json`（见 [icons/README.md](../icons/README.md)） |
| `tokens/` | Design Tokens：`reference|semantic|component` × `light|dark` |
| `public/fonts/` | 图标 web 字体（`icons:sync` 产物） |
| `public/icons/manifest.json` | 图标清单（`icons:sync` 产物） |
| `public/media/` | 规范配图（已提交；MDX 用 `/media/...`；勿用 gitignore 的 `uploads/`） |
| `scripts/` | 仓库脚本（`generate-icon-manifest.mjs`、`import-os4-tokens.mjs`；`token-check/` 下为 Token 库快照导出 / 合并 / 校验） |
| `tokens/figma/` | Token 绑定检查用的 Figma 库快照（`hyperos-design-token.snapshot.json`、`miuix-kit-legacy-variables.json`；与 `tokens/*.{light,dark}.json` 不是同一份数据） |
| `src/app/tools/` | 工具页外壳（PillNav）与 `tools.css` / `arc-theme.css`；当前只有 `token-check/` |
| `src/app/api/token-check/` | Token 绑定检查 API |
| `src/lib/token-check/` | Token 绑定检查引擎（纯函数 + 单测） |
| `src/components/token-check/` | Token 绑定检查页面 UI |
| `src/components/arc/` | Arc 组件源码（手动拷入并本地化；仅工具页使用） |
| `src/lib/hidden-nav-pages.ts` | 隐藏页白名单：命中时 docs 侧栏整体隐藏（`HiddenNavSidebar`） |
| `src/lib/hidden-sidebar-sections.ts` | OS4 暂不展示的一级目录（人机交互 / 设计模式 / 系统特性 / 多端设备）；`HiddenSidebarSections` 渲染侧栏与上一页/下一页时跳过，URL 仍可达 |
| `patches/` | patch-package 补丁（`next-themes+0.4.6.patch`；`postinstall` 自动应用） |
| `public/admin/` | TinaCMS 后台静态产物（`tinacms build` 生成；**gitignore**） |
| `src/components/docs/` | `DocsVersionSwitcher`、`FigmaJumpButton`、`DocMeta`、`DocsDesignCodePilot` / `DocsModeSwitch`（Design / Code 双模）、`HiddenNavSidebar`、`HiddenSidebarSections` |
| `drawer-code.mdx`、`top-app-bar-code.mdx`、`button-code.mdx`、`dialog-code.mdx`、`search-bar-code.mdx`、`menu-code.mdx`、`floating-action-button-code.mdx`、`noticebar-code.mdx`、`switch-code.mdx`、`index-bar-code.mdx`、`list-code.mdx`、`date-time-picker-code.mdx`、`badge-code.mdx`、`bottom-navigation-code.mdx`、`bottom-toolbar-code.mdx`、`tabs-code.mdx`、`segmented-button-code.mdx`、`side-navigation-code.mdx`、`proximity-pairing-code.mdx`、`slider-code.mdx` | Design / Code 双模的 Code 侧正文（**不进 `meta.json`**；由 `page.tsx` 直取渲染，URL 仍可直达） |
| `src/components/ai/` | Ask AI：`AiAssistant` 门闩 + `search` 浮动面板（AI Elements） |
| `src/components/ai-elements/` | AI Elements（conversation / message / prompt / tool） |
| `src/components/ui/` | shadcn 基础组件（Ask AI chrome；非文档 Web demo） |
| `src/lib/ai/` | Ask AI：config / provider / prompt / search-docs / document-sources / types |
| `src/app/api/chat/` | Ask AI 流式对话 API |
| `components.json` | shadcn / AI Elements 注册表 |
| `src/components/BackToTop.tsx` | 「返回顶部」；首页不挂载（与 Ask AI 冲突）；`/resources` 经 `ResourcesBackToTop` 使用 |
| `src/components/SkipLink.tsx` | 「跳到正文」（文档页 `#nd-page`，其余 `#main`；根布局挂载） |
| `src/app/error.tsx` / `not-found.tsx` / `robots.ts` | 全站错误页、404、robots（允许 `/`，禁止 `/admin`） |
| `src/components/easter-egg/` | 全站彩蛋（`EasterEggProvider` 挂根布局；短时连点打开签名浮层） |
| `src/components/home/` | Landing：`PillNav` + typotab 区块（`TypoHero` / `TypoValueProp` / `TypoRecentUpdates` / `TypoFaq` 等） |
| `src/components/mdx/` | 自定义 MDX（含 `DocsImage` / `DocFancybox` / `SpecImageGrid` / `IconGallery` 等） |
| `docs/superpowers/` | Agent 历史 specs / plans（非对外；与站点内容无关，路径和待办不作为当前实现依据） |
| `docs/design-references/` | 参考站点截图（typotab.com、aiforui.dev；非对外） |
| `docs/research/` | 调研笔记（`aiforui.dev` → `/resources`；`typotab.com` → Landing typotab） |
| `src/lib/git-file-mtime.ts` / `git-file-mtime.test.mjs` | 文档「更新时间」（git 最后提交日；一次 `git log` 取全部文件，进程内缓存，dev 下新提交需重启才刷新） |
| `src/lib/recent-docs.ts` | Landing「最近更新」：按 git 提交时间排序的 OS4 文档（跳过总览页与 `-code` 伴生页） |
| `src/lib/icons.ts` | 图标 manifest 读取 |
| `src/lib/icon-query.ts` / `icon-query.test.mjs` | 图标筛选、Unicode / 色彩格式化、预览布局及纯逻辑测试 |
| `src/lib/search-tokenizer.ts` | Orama 中英文混合搜索分词（`Intl.Segmenter('zh-CN')`） |
| `src/lib/shared.ts` | 站点常量、默认维护人、飞书 AppLink |
| `src/lib/tina-docs.ts` / `tina-docs-client.ts` / `tina-node-handler.ts` | Tina 文档读取与 `/api/tina` 桥接 |
| `source.config.ts` | MDX frontmatter schema |
| `tina/` | TinaCMS schema 与已提交的 `__generated__/`、`tina-lock.json`（均为产物，改 schema 后需同步提交） |
| `tina/schema/shared-fields.ts` | `createDocsCollection` 工厂 + frontmatter / body 字段（改 collection 结构动这里） |
| `tina/schema/blocks.ts` | 7 个正文 block 模板（StatusBadge / FigmaEmbed / FigmaPrototypeEmbed / TokenTable / IconGallery / DosDonts / PlatformCodeBlock） |
| `Dockerfile` | 生产镜像（不跑 `tinacms build`；builder 保留 `.git`） |
| `AGENTS.md` / `CLAUDE.md` | Agent 工作指引 |

## 变更摘要

- **2026-12-04**：全仓文档同步。`/docs` 默认入口改记为 OS4 标题栏页（`/docs/os4/components/navigation/top-app-bar`），`/docs/os5` 同步；补记 OS4 侧栏暂不展示的 4 个一级目录（`hidden-sidebar-sections.ts` + `HiddenSidebarSections`）与通用设计标准下 `!layout` 等排除项；单测计数改为 40 suites / 140 tests（新增 `git-file-mtime.test.mjs`）；目录树补上 `DocsModeSwitch`、`docs-version-tabs`、`git-file-mtime`。
- **2026-11-12**：全仓文档同步。补记 Figma Token 绑定检查（`/tools/token-check`、`POST /api/token-check`、`src/lib/token-check/`、Arc 组件、`tokens/figma/` 快照、`scripts/token-check/`）在 README / AGENTS / 本索引 / technical-design 的目录树与入口；单测计数改为 39 suites / 138 tests；deployment 增加 Token 检查环境变量一节；roadmap 更新 Token 检查进度（第一期已合入 `main`，值匹配与悬停详情卡随 !10 合入）；补记隐藏页机制（`hidden-nav-pages.ts`）。新增根目录 [DESIGN.md](../DESIGN.md)，按 Google DESIGN.md 规范（alpha，YAML Token + 正文）记录文档站自身的视觉与交互约定，可用 `npx -y @google/design.md lint DESIGN.md` 校验。
- **2026-10-13**：Ask AI 模型改为 `amber_ai/claude-sonnet-5`（`ppio/pa/claude-sonnet-4-6` 已下线）；staging 与 prod 均已发布。单测计数仍为 15 suites / 35 tests，补记 `document-sources`；目录树补上 `SkipLink`、全站 `error` / `not-found` / `robots`。`docs/superpowers/plans/` 中 Ask AI、图标字体两份计划标为已失效，彩蛋计划标为已执行完毕。
- **2026-08-21**：全仓文档同步：补齐图标查询单测与当前 14 suites / 32 tests，修正图标资产从 SVG 到 5 套可变字体的旧称，更新 `/icons` 能力、IA 与 947 glyph 路线图状态，并扩充调研目录索引。
- **2026-08-20（二）**：HyperOS 图标库迁出 Fumadocs 文档壳，独立页 `/icons`（套件导航；无 docs 侧栏；后与首页/资源共用 PillNav）；旧 `/docs/**/icons` 等 301 至此。
- **2026-08-20**：`IconGallery` 改为 HyperOS Symbols 可变字体画廊（5 套件 + 搜索 / 复制字符、Unicode、Glyph Index）；下线 SVG 管线与 `icons:import`，真源改为 `icons/font/*.ttf`。
- **2026-08-17（二）**：修正 `IconGallery` 的能力过度声称。README / AGENTS / technical-design 三处原写「分类 / 搜索 / 深浅色 / 复制名称与 SVG」，但 `src/components/mdx/IconGallery.tsx` 只有 `activeCategory` 与 `copiedKey` 两个 state——**没有搜索框、没有深浅色切换**，预览底色固定白、单色图标固定 `#111111`；复制的是 icon `id` 而非 name。全部统一为「分类过滤 / 复制 ID 与 SVG」。同批核对 `TokenTable`（Light/Dark ModeToggle）、`DocsImage`（`rounded-none` + `data-fancybox="doc-gallery"`）、`DocFancybox`（`Carousel.infinite: false`）、`FigmaEmbed`（`embed-host=hyperos-ds` + `mode=dev`）、`SpecImageGrid` 均与文档描述一致，无需改动。
- **2026-08-17**：第二轮文档 / 依赖同步。依赖清理：移除源码零引用的孤儿依赖 `react-markdown`（streamdown 走 `unified` + `hast-util-to-jsx-runtime`，并不依赖它），CLI 工具 `shadcn` 由 `dependencies` 移入 `devDependencies`（`output: 'standalone'` 下二者本就不进运行镜像）。文档补记：`tina/schema/shared-fields.ts` 才是 collection 工厂（改结构动这里，非 `blocks.ts`）、Ask AI 检索 tool 对模型暴露名为 `search`（实现 `searchDocs`）、`tinacms build` 会往 `client.ts` 注入本机 `cacheDir` 不可提交。校验：`meta.json` 与 MDX 一一对应（仅 `drawer-code.mdx` 有意未注册）、icons 90/90/90 同步、TokenTable `groups` 示例全部有效。
- **2026-08-14**：全仓文档与依赖引用同步。补记此前文档零覆盖的三项事实：`patches/` + **patch-package**（`postinstall` 依次跑 `fumadocs-mdx` 与 `patch-package`）、纯逻辑单测（`node --test "src/**/*.test.mjs"`，无 `npm test` script）、`public/admin/` 与 `docs/design-references/`；`technical-design.md` §4.2 结构树按实际补齐（`api/chat`、`components/ai*`、`ui/`、`lib/recent-docs` 等），§4.3 记录 `fumadocs-ui` 为 npm alias（`@fumadocs/base-ui@16.11.1`）。Ask AI 正式环境已注入 `MI_LLM_*` 并发布，staging 待补（部署空间之间环境变量不继承）。
- **2026-08-13**：补记文档页 **Design / Code 双模 pilot**（仅「抽屉浮窗」；`drawer-code.mdx` 不进侧栏、Code 模式 TOC 走 portal 不改原生 TOC DOM；机制与已知限制见 [technical-design.md §5.4](./technical-design.md)、ADR-007）。Ask AI 检索层去掉调试期遗留的「圆角 / 36dp」硬编码回退词，并将检索故障与「无结果」区分开（`src/lib/ai/search-docs.ts`）。
- **2026-08-13**：沉淀 Ask AI 线上配置：Matrix 部署空间 **编辑 → 主容器环境变量**（Oncall 确认；勿用「设置 → 变量配置」）；首页永久移除「多场景设计最佳实践」（删除 `TypoApps` 与 `public/home/app-icons`）。另：docs 侧栏移除「资源」一级（图标库页 URL 保留）；「多端设备标准」补齐二级占位页；OS4 / OS5 同步。
- **2026-08-12**：侧栏「应用最佳实践标准」更名为「设计模式」（路径仍为 `best-practices/`）；OS4/OS5 补齐 11 个二级占位页；首页移除「返回顶部」以免与 Ask AI 入口重叠（`/resources` 仍保留）。
- **2026-08-11**：Ask AI 全站浮动问答（`/api/chat` + `@ai-sdk/anthropic` 小米网关；检索 Orama OS4；UI 为 AI Elements + shadcn；`/admin` 隐藏）；规格 / 计划见 `docs/superpowers/`。
- **2026-07-29**：全站彩蛋浮层（`src/components/easter-egg/`，根布局挂载）；OS4「按钮 Button」规范按源稿入库（配图 `public/media/os4/components/actions/button/`）；`docs/superpowers/` 记录彩蛋设计 / 实现计划。
- **2026-07-28**：`/resources` 补齐 `#catalog`、右侧 Codex 锚点导航、Feature 卡标题 CTA（非整卡链接）、Device Assets 外链；PillNav 当前页改为短圆角底线；Engineering 目录待定项与维护团队胶囊跳转仍占位。
- **2026-07-27**：Landing 增加设计资源中心 `/resources`（Catalog 页内锚点、Components / Tools / Token / Fonts / Icon / Brand 分区）；调研笔记见 `docs/research/aiforui.dev/`。
- **2026-07-23**：文档配图 Fancybox 同页画廊（`DocsImage` + `DocFancybox` + `@fancyapps/ui`）；规范图入库 `public/media/`；OS4「抽屉浮窗」规范上线。
- **2026-07-21**：侧栏「资源」一级目录；图标页迁至 `/docs/os4/resources/icons`，更名为 HyperOS 图标库；修正旧 `resources/*` 通配重定向冲突。
- **2026-07-20**：OS4 Token 真源入库（`tokens/{reference,semantic,component}.{light,dark}.json`）；TokenTable 支持 Light / Dark。
- **2026-07-17**：图标预览（`IconGallery` + `icons/` 资产管线）；侧栏曾为 OS 一级入口 `/docs/os4/icons`。
- **2026-07-10**：取消无语义的 `docs/v1/`，工程文档扁平到 `docs/`；`sidebar-ia-draft` → `sidebar-ia`，`user-id` → `maintainers`。
- **2026-07-10**：文档页元信息（更新时间 / 维护人）；移除「通用设计总览」。
- **2026-07-10**：按全景图重构侧栏 IA；文档页「跳转 Figma」。
- **2026-07-09**：OS 版本分目录；部署指南；TinaCMS 本地 `/admin`。
