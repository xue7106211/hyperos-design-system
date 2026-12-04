import { source } from '@/lib/source';
import { getDocsVersionTabs } from '@/lib/docs-version-tabs';
import { DocsVersionSwitcher } from '@/components/docs/DocsVersionSwitcher';
import {
  HiddenNavSidebarProvider,
  HiddenNavSidebarRoot,
  HiddenNavSidebarTrigger,
  useHiddenNavSidebar,
} from '@/components/docs/HiddenNavSidebar';
import {
  HiddenSidebarFolder,
  HiddenSidebarItem,
} from '@/components/docs/HiddenSidebarSections';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';

export default function Layout({ children }: LayoutProps<'/docs'>) {
  const tree = source.getPageTree();
  const tabs = getDocsVersionTabs(tree);

  return (
    <DocsLayout
      tree={tree}
      tabs={false}
      sidebar={{
        banner: <DocsVersionSwitcher key="docs-version-switcher" tabs={tabs} />,
        components: {
          Folder: HiddenSidebarFolder,
          Item: HiddenSidebarItem,
        },
      }}
      slots={{
        sidebar: {
          provider: HiddenNavSidebarProvider,
          root: HiddenNavSidebarRoot,
          trigger: HiddenNavSidebarTrigger,
          useSidebar: useHiddenNavSidebar,
        },
      }}
      {...baseOptions()}
    >
      {children}
    </DocsLayout>
  );
}
