/**
 * OS4 侧栏暂不展示的一级目录。正文和 `meta.json` 都保留，直接打开 URL 仍然可达。
 * 必须留在页面树里，否则打开这些页面时侧栏会退回版本根节点，通用设计标准和控件与组件也会消失。
 */
const HIDDEN_SIDEBAR_FOLDERS = [
  'os4/interaction',
  'os4/best-practices',
  'os4/system',
  'os4/multi-device',
] as const;

const HIDDEN_SIDEBAR_URLS = HIDDEN_SIDEBAR_FOLDERS.map(
  (folder) => `/docs/${folder}`,
);

export function isHiddenSidebarFolder(folder: string | undefined): boolean {
  return (
    folder !== undefined &&
    (HIDDEN_SIDEBAR_FOLDERS as readonly string[]).includes(folder)
  );
}

export function isHiddenSidebarUrl(url: string): boolean {
  const path = normalizeSidebarPath(url);
  return HIDDEN_SIDEBAR_URLS.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

/** OS4 通用设计标准下暂不展示于侧栏的页面（`meta.json` 用 `!` 排除；URL 仍可直接打开）。 */
const HIDDEN_SIDEBAR_GENERAL_URL_PREFIXES = [
  '/docs/os4/general/layout',
  '/docs/os4/general/motion',
  '/docs/os4/general/copywriting',
  '/docs/os4/general/inclusive',
] as const;

const HIDDEN_SIDEBAR_GENERAL_FOLDERS = ['os4/general/inclusive'] as const;

function normalizeSidebarPath(url: string): string {
  return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url;
}

export function isHiddenSidebarGeneralPage(url: string): boolean {
  const path = normalizeSidebarPath(url);
  return HIDDEN_SIDEBAR_GENERAL_URL_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

export function isHiddenSidebarGeneralFolder(
  folder: string | undefined,
): boolean {
  return (
    folder !== undefined &&
    (HIDDEN_SIDEBAR_GENERAL_FOLDERS as readonly string[]).includes(folder)
  );
}

/** 侧栏与页脚导航均应跳过的 URL（一级隐藏目录 + 通用设计隐藏页）。 */
export function isHiddenSidebarNavUrl(url: string): boolean {
  return isHiddenSidebarUrl(url) || isHiddenSidebarGeneralPage(url);
}
