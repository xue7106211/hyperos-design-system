# Docs 侧边栏目录对照（基于设计系统全景图）

> **状态**：已落地到 `content/docs/`；docs 侧栏不含「资源」一级（图标库在 `/icons`）；本文件为侧栏对照源  
> **日期**：2026-08-13  
> **来源**：HyperOS 设计系统全景图（经人工优化）  
> **约束**：
> - 保留现有站点 Index「HyperOS 4 Design System」
> - **一级目录的模块总览**：通用设计标准保留侧栏中的 `index`。控件与组件不再单列总览。人机交互标准、设计模式、系统特性与能力标准、多端设备标准仍在 `meta.json` 与正文中，OS4 侧栏渲染时跳过（见 `src/lib/hidden-sidebar-sections.ts`）
> - **通用设计标准子页**：布局、动效、文案指南、包容性设计（含子页）在 `content/docs/os4/general/meta.json` 中以 Fumadocs `!` 前缀排除侧栏展示，正文与 URL 仍保留。该 `meta.json` 没有 `...`，未列出的页面本来就不进侧栏和页脚 prev/next，无需额外过滤；总览页 `general/index.mdx` 的章节列表也已同步去掉这几项
> - 侧栏已按本列表落地；后续改动请同步 `content/docs/os4/**/meta.json`
> - Landing「设计资源」入口 `/resources` **不属于** docs 侧栏；见 [information-architecture.md](./information-architecture.md)
> - Code 侧正文（`drawer-code.mdx`、`top-app-bar-code.mdx`、`button-code.mdx`、`dialog-code.mdx`、`search-bar-code.mdx`、`menu-code.mdx`、`floating-action-button-code.mdx`、`noticebar-code.mdx`、`switch-code.mdx`、`index-bar-code.mdx`、`list-code.mdx`、`date-time-picker-code.mdx`、`badge-code.mdx`、`bottom-navigation-code.mdx`、`bottom-toolbar-code.mdx`、`tabs-code.mdx`、`segmented-button-code.mdx`、`side-navigation-code.mdx`、`proximity-pairing-code.mdx`、`slider-code.mdx`）**故意不进侧栏 / `meta.json`**（同目录 `{页面}-code.mdx` 约定；机制见 [technical-design.md §5.4](./technical-design.md)），本对照表中不体现

---

## 目标侧栏结构

```text
HyperOS 4 Design System          # 站点 Index（保留现有 /docs/os4）
├── 通用设计标准
│   ├── Index                    # 模块总览
│   ├── 设计理念
│   ├── 设计原则
│   ├── Design Token
│   ├── 布局
│   ├── 动效
│   ├── 文案指南
│   └── 包容性设计
│       ├── 无障碍设计
│       └── 国际化设计
├── 控件与组件
│   ├── 导航搜索
│   │   ├── 标题栏 Action Bar
│   │   ├── 分段按钮 Segmented Button
│   │   ├── 子页签 Tabs
│   │   ├── 搜索栏 SearchBar
│   │   ├── 侧边导航栏 Sidebar Navigation
│   │   ├── 导航栏 Navigation
│   │   ├── 工具栏 ToolBar
│   │   ├── 页面指示器 Page Controls
│   │   ├── 索引条 Index
│   │   └── 滚动条 Scroll bar
│   ├── 菜单和操作
│   │   ├── 按钮 Button
│   │   ├── 行动操作按钮 ActionSheet Button
│   │   └── 菜单 Menu
│   ├── 选择和输入
│   │   ├── 开关 Switch
│   │   └── 时间/日期选择器 Picker
│   ├── 容器类
│   │   ├── 对话框 Dialog
│   │   ├── 设备连接弹窗 Proximity Pairing Dialog
│   │   ├── 抽屉浮窗 Bottom Sheet
│   │   └── 信息提示条 Noticebar
│   └── 展示类
│       ├── 列表 List
│       └── 新事件提示 Badge
```

人机交互标准、设计模式、系统特性与能力标准、多端设备标准仍登记在 `content/docs/os4/meta.json`，正文也保留。OS4 侧栏渲染时跳过这四项，直接打开原 URL 仍然可达。

---

## 缩进列表（便于直接编辑）

- HyperOS 4 Design System（站点 Index，保留）
- 通用设计标准
  - Index（模块总览）
  - 设计理念
  - 设计原则
  - Design Token
  - 布局
  - 动效
  - 文案指南
  - 包容性设计
    - 无障碍设计
    - 国际化设计
- 控件与组件
  - 导航搜索
    - 标题栏 Action Bar
    - 分段按钮 Segmented Button
    - 子页签 Tabs
    - 搜索栏 SearchBar
    - 侧边导航栏 Sidebar Navigation
    - 导航栏 Navigation
    - 工具栏 ToolBar
    - 页面指示器 Page Controls
    - 索引条 Index
    - 滚动条 Scroll bar
  - 菜单和操作
    - 按钮 Button
    - 行动操作按钮 ActionSheet Button
    - 菜单 Menu
  - 选择和输入
    - 开关 Switch
    - 时间/日期选择器 Picker
  - 容器类
    - 对话框 Dialog
    - 设备连接弹窗 Proximity Pairing Dialog
    - 抽屉浮窗 Bottom Sheet
    - 信息提示条 Noticebar
  - 展示类
    - 列表 List
    - 新事件提示 Badge

以下四项目录仍在目录数据里，OS4 侧栏不展示（文件保留，URL 仍可直达）：人机交互标准、设计模式、系统特性与能力标准、多端设备标准。

---

## 与旧侧栏对照（迁移记录）

| 旧结构（os4） | 新结构（已落地） | 备注 |
|-------------|-----------------|------|
| Index：HyperOS 4 Design System | 保留 | 不改 title / 路由 |
| Foundations | 通用设计标准（`general/`） | 总览 / 理念 / 原则 / Token / 布局 / 动效 / 文案 / 包容性 |
| Icons | HyperOS 图标库（`/icons`，不在侧栏） | 独立页；入口改走 `/resources` |
| Components（actions / inputs / …） | 控件与组件（导航搜索 / 菜单和操作 / 选择和输入 / 容器类 / 展示类） | 分组与叶子页按本列表重划；中英对照见上 |
| Patterns | 系统特性与能力标准 / 展示类空状态等 | 旧路径 301 到 `system` 或对应组件页 |
| Resources | 设计模式（`best-practices/`） | 旧 Resources 页暂重定向至 best-practices；图标库不在侧栏一级 |
| （无） | 人机交互标准 | 新增一级 |
| （无） | 多端设备标准 | 新增一级；二级：设备特性发挥 / 设备互通与跨设备协同 / 应用最佳实践 |
| （无） | （已移出侧栏）资源 | 图标库页 `/icons`；设计资产入口为 `/resources` |
---

## 英文命名备注（可改）

以下英文名按现有文档 + 常见 DS 命名拟定，若与 HyperOS 官方英文不一致请直接改缩进列表：

| 中文 | 英文（草案） | 依据 |
|------|-------------|------|
| 标题栏 | Action Bar | 现有 `top-app-bar.mdx` |
| 行动操作按钮 | ActionSheet Button | 现有 `floating-action-button.mdx`；规范正文为 ActionSheet，不是悬浮按钮 |
| 抽屉浮窗 | Bottom Sheet | 含抽屉、浮窗、近手浮窗；落地页 `containers/drawer` |
| 索引条 | Index | 现有 `index-bar.mdx` |

确认后的版本已用于：

1. 更新 `content/docs/os4/**/meta.json` 与目录（已落地）
2. 同步 `docs/information-architecture.md`
3. 处理旧路径重定向与 Tina collections

后续改侧栏请同步本文件与 `content/docs/os4/**/meta.json`。
