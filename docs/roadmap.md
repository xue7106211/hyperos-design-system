# HyperOS Design System 文档站 — V1 实施路线图

> **版本**：V1.1
> **状态**：Phase 0–1 已完成；Phase 2 TinaCMS 本地模式已接入；独立图标库与 Ask AI 已上线（更新于 2026-08-21）

## 已完成

- [x] Fumadocs + Next.js 脚手架（npm，`+next+fuma-docs-mdx` 模板）
- [x] HyperOS Logo 与 Landing 页
- [x] 自定义 MDX 组件（FigmaEmbed、FigmaPrototypeEmbed、TokenTable、PlatformTabs、StatusBadge、DosDonts）
- [x] FigmaEmbed Dev Mode（`mode="dev"`）与 Button 完整规范页
- [x] 完整 IA 骨架 + MVP 示范页
- [x] OS4 Design Tokens 真源入库（Reference / Semantic / Component × Light / Dark）+ TokenTable 模式切换
- [x] 紧凑排版、sidebar 贴左 + 内容居中布局
- [x] 全文搜索、明暗主题、LLM 导出（`llms.txt` / `llms-full.txt`）
- [x] `AGENTS.md`、`CLAUDE.md` 与工程设计文档索引
- [x] TinaCMS `/admin` 本地模式 + 自定义 MDX block（FigmaEmbed、TokenTable、DosDonts、PlatformCodeBlock）
- [x] OS 版本分目录（`content/docs/os4`、`os5`）+ 侧边栏 `DocsVersionSwitcher` + 旧路径重定向
- [x] Docker / MiFlow / Matrix 部署文档（[deployment.md](./deployment.md)；正式环境当前需 Matrix 手动发 `prod-*`）
- [x] 按设计系统全景图重构侧栏 IA（`general` / `components` / `interaction` / `system` / `multi-device` / `best-practices`；对照 [sidebar-ia.md](./sidebar-ia.md)）
- [x] 文档页操作栏「跳转 Figma」（`FigmaJumpButton`；默认库 URL 见 `src/lib/shared.ts`）
- [x] 图标库页 `/icons`（HyperOS Symbols 独立页；旧 docs 路径 301）
- [x] 图标预览页 + `IconGallery` + `icons/` 资产管线（5 套 TTF 可变字体、947 个 glyph；`icons:sync`）
- [x] 文档配图 Fancybox 同页画廊（`DocsImage` + `DocFancybox` + `@fancyapps/ui`；资产 `public/media/`）
- [x] OS4「抽屉浮窗 Bottom Sheet」规范页（`containers/drawer`）
- [x] 设计资源中心 `/resources`（Catalog `#catalog` + 分区锚点、Codex 侧栏、Feature 卡标题 CTA、Landing PillNav「设计资源」）
- [x] 全站彩蛋浮层（`src/components/easter-egg/`；根布局挂载，短时连点打开签名面板）
- [x] OS4「按钮 Button」规范按源稿入库（配图 `public/media/os4/components/actions/button/`；维护人 / Figma 节点已绑定）
- [x] Ask AI 文档问答助手（AI Elements + shadcn UI；`POST /api/chat` + `@ai-sdk/anthropic` 小米网关；Orama `searchDocs` 仅 OS4；线上 Matrix **编辑 → 主容器环境变量** 注入 `MI_LLM_*`；spec 见 [ai-assistant-design](./superpowers/specs/2026-08-11-ai-assistant-design.md)；步骤见 [deployment.md](./deployment.md)）
- [x] 侧栏「设计模式」（原「应用最佳实践标准」；路径 `best-practices/`）补齐二级占位页（OS4/OS5）；首页移除「返回顶部」；永久删除「多场景设计最佳实践」区块（`TypoApps` + `public/home/app-icons`）
- [x] 文档页 Design / Code 双模（约定为同目录 `{页面}-code.mdx`：抽屉浮窗、标题栏、按钮、弹窗、搜索栏、菜单、行动操作按钮、信息提示条、开关、索引条、列表、时间/日期选择器、新事件提示、导航栏、工具栏、标签栏、分段控制按钮、侧边导航栏、设备连接弹窗；不进侧栏；元信息栏 segmented 切换 + Code 模式 TOC portal；机制见 [technical-design.md §5.4](./technical-design.md)）

## 下一步

- [ ] Figma Token 绑定检查 `/tools/token-check`：第一期覆盖率 + `reference-tier` 已合入 `main`；L3 值匹配（`nearest.ts`）与悬停详情卡已实现（GitLab !10）；待在 Matrix 配置 `FIGMA_ACCESS_TOKEN` 实测；后续作用域 / 语义检查（[spec](./superpowers/specs/2026-11-09-figma-token-check-design.md)）
- [ ] Design / Code 双模：Code 页是否排除出搜索索引；补 Tina 正文编辑绑定
- [ ] **staging** Matrix 注入 `MI_LLM_*` 并验收 Ask AI 入口（正式环境已于 2026-08-14 在部署单主容器环境变量注入并发布；staging 为独立部署空间，不继承 prod 变量。见 [deployment.md](./deployment.md)「Ask AI 环境变量」）
- [ ] 发布 HyperOS 5 文档内容并解除 OS5 禁用 / 重定向
- [ ] 图标分类 / 命名规范化（字体真源与 947 个 glyph 已入库）
- [ ] `/resources` Engineering 目录外链与维护团队落地页（`taughtByHref`）补齐
- [ ] MiFlow `main` 流水线补「发布prod」（与 staging 对称），减少手动发布
- [ ] TinaCMS 生产鉴权（Auth.js / 内网 SSO）与 Git 同步
- [ ] Phase 2：TinaCloud 或自托管 datalayer 部署
- [ ] Phase 3：Tokens Studio → Git 自动同步；补充 Typography Token
- [ ] Figma Code Connect（Compose / SwiftUI）试点
- [ ] 已有规范文本批量导入
- [ ] 站点字体核实：根布局同时挂 Inter（next/font）与 Geist（`--font-sans`），在浏览器确认实际生效字体；若是 Inter，考虑去掉 Geist 加载（DESIGN.md Typography 暂按 Inter 记）
- [ ] 资源页主 / 次文字色（`#000` / `#404040`）是否与 Landing（`#21201c` / `#43423d`）统一，需设计确认

## 相关文档

- [部署指南：MiFlow / Matrix](./deployment.md)
- [技术设计方案](./technical-design.md)
- [站点信息架构](./information-architecture.md)
- [侧栏目录对照（全景图）](./sidebar-ia.md)
- [工程设计文档索引](./index.md)
- [图标资产约定](../icons/README.md)
- [AGENTS.md](../AGENTS.md) · [CLAUDE.md](../CLAUDE.md)
