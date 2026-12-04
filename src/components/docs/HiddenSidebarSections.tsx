'use client';

import { useMemo, type ReactNode } from 'react';
import { usePathname } from 'fumadocs-core/framework';
import type * as PageTree from 'fumadocs-core/page-tree';
import {
  SidebarFolder,
  SidebarFolderContent,
  SidebarFolderLink,
  SidebarFolderTrigger,
  SidebarItem,
  useFolderDepth,
} from 'fumadocs-ui/components/sidebar/base';
import { useTreePath } from 'fumadocs-ui/contexts/tree';
import {
  PageFooter,
  type FooterProps,
} from 'fumadocs-ui/layouts/docs/page';
import { useFooterItems } from 'fumadocs-ui/utils/use-footer-items';
import {
  isHiddenSidebarFolder,
  isHiddenSidebarGeneralFolder,
  isHiddenSidebarGeneralPage,
  isHiddenSidebarNavUrl,
  isHiddenSidebarUrl,
} from '@/lib/hidden-sidebar-sections';

function isCurrent(url: string, pathname: string) {
  const normalize = (value: string) =>
    value.length > 1 && value.endsWith('/') ? value.slice(0, -1) : value;
  return normalize(url) === normalize(pathname);
}

const folderItemClass =
  'relative flex w-full flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0 transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none';

const leafItemClass =
  'relative flex flex-row items-center gap-2 rounded-lg p-2 text-start text-fd-muted-foreground wrap-anywhere [&_svg]:size-4 [&_svg]:shrink-0 transition-colors hover:bg-fd-accent/50 hover:text-fd-accent-foreground/80 hover:transition-none data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary data-[active=true]:hover:transition-colors';

function folderOffset(depth: number) {
  return `calc(${2 + 3 * depth} * var(--spacing))`;
}

/** 侧栏里跳过暂不展示的一级目录。其余目录补上文档布局原本加在文件夹上的样式。 */
export function HiddenSidebarFolder({
  item,
  children,
}: {
  item: PageTree.Folder;
  children: ReactNode;
}) {
  const path = useTreePath();
  const pathname = usePathname();
  const depth = useFolderDepth() + 1;
  if (isHiddenSidebarFolder(item.$ref?.folder)) return null;
  if (isHiddenSidebarGeneralFolder(item.$ref?.folder)) return null;

  const itemStyle = { paddingInlineStart: folderOffset(depth - 1) };

  return (
    <SidebarFolder
      collapsible={item.collapsible}
      active={path.includes(item)}
      defaultOpen={item.defaultOpen}
    >
      {item.index ? (
        <SidebarFolderLink
          href={item.index.url}
          active={isCurrent(item.index.url, pathname)}
          className={`${folderItemClass} data-[active=true]:bg-fd-primary/10 data-[active=true]:text-fd-primary data-[active=true]:hover:transition-colors ${depth > 1 ? "data-[active=true]:before:content-[''] data-[active=true]:before:bg-fd-primary data-[active=true]:before:absolute data-[active=true]:before:w-px data-[active=true]:before:inset-y-2.5 data-[active=true]:before:inset-s-2.5" : ''}`}
          style={itemStyle}
        >
          {item.icon}
          {item.name}
        </SidebarFolderLink>
      ) : (
        <SidebarFolderTrigger className={folderItemClass} style={itemStyle}>
          {item.icon}
          {item.name}
        </SidebarFolderTrigger>
      )}
      <SidebarFolderContent
        className={`relative flex flex-col gap-0.5 pt-0.5 ${depth === 1 ? "before:content-[''] before:absolute before:w-px before:inset-y-1 before:bg-fd-border before:inset-s-2.5" : ''}`}
      >
        {children}
      </SidebarFolderContent>
    </SidebarFolder>
  );
}

/** 侧栏叶子项：跳过通用设计标准下 `!` 排除的页面。 */
export function HiddenSidebarItem({ item }: { item: PageTree.Item }) {
  const pathname = usePathname();
  const depth = useFolderDepth();
  if (isHiddenSidebarGeneralPage(item.url)) return null;

  return (
    <SidebarItem
      href={item.url}
      external={item.external}
      active={isCurrent(item.url, pathname)}
      icon={item.icon}
      className={`${leafItemClass} ${depth >= 1 ? "data-[active=true]:before:content-[''] data-[active=true]:before:bg-fd-primary data-[active=true]:before:absolute data-[active=true]:before:w-px data-[active=true]:before:inset-y-2.5 data-[active=true]:before:inset-s-2.5" : ''}`}
      style={{ paddingInlineStart: folderOffset(depth) }}
    >
      {item.name}
    </SidebarItem>
  );
}

/** 可见页的上一页 / 下一页不再指向已隐藏的目录。 */
export function HiddenSidebarFooter(props: FooterProps) {
  const footerList = useFooterItems();
  const pathname = usePathname();
  const items = useMemo(() => {
    if (props.items) return props.items;
    const onHiddenPage =
      isHiddenSidebarUrl(pathname) || isHiddenSidebarGeneralPage(pathname);
    const list = onHiddenPage
      ? footerList
      : footerList.filter((item) => !isHiddenSidebarNavUrl(item.url));
    const index = list.findIndex((item) => isCurrent(item.url, pathname));
    if (index === -1) return {};
    return {
      previous: list[index - 1],
      next: list[index + 1],
    };
  }, [footerList, pathname, props.items]);

  return <PageFooter {...props} items={items} />;
}
