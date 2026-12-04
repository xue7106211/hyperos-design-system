import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // 构建机上文档页和 git 历史一起变多后，默认 60 秒会把整次静态导出判失败。
  staticPageGenerationTimeout: 180,
  experimental: {
    // Kaniko 内存有限，压低每个 worker 同时导出的页数，避免互相拖过超时。
    staticGenerationMaxConcurrency: 2,
  },
  // 容器化部署输出：只打包运行必需的最小 node_modules，配合 Dockerfile 的 runner 阶段使用
  output: 'standalone',
  images: {
    // Next 16 默认仅允许 q=75；Hero 需要更高质量
    qualities: [75, 90],
  },
  async redirects() {
    return [
      {
        source: '/docs',
        destination: '/docs/os4/components/navigation/top-app-bar',
        permanent: false,
      },
      {
        source: '/docs/os5',
        destination: '/docs/os4/components/navigation/top-app-bar',
        permanent: false,
      },
      {
        source: '/docs/os4/resources/icons',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os5/resources/icons',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os5/general/icons',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os5/icons',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os5/:path*',
        destination: '/docs/os4/:path*',
        permanent: false,
      },

      // —— 旧 IA（无 os 前缀）→ 新 os4 路径 ——
      {
        source: '/docs/foundations',
        destination: '/docs/os4/general',
        permanent: true,
      },
      {
        source: '/docs/foundations/iconography',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os4/general/icons',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os4/icons',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/foundations/:path*',
        destination: '/docs/os4/general/:path*',
        permanent: true,
      },
      {
        source: '/docs/components/:path*',
        destination: '/docs/os4/components/:path*',
        permanent: true,
      },
      {
        source: '/docs/patterns/:path*',
        destination: '/docs/os4/system/:path*',
        permanent: true,
      },
      {
        source: '/docs/resources/:path*',
        destination: '/docs/os4/best-practices',
        permanent: true,
      },

      // —— 旧 os4 Foundations → 通用设计标准 ——
      {
        source: '/docs/os4/foundations',
        destination: '/docs/os4/general',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/index',
        destination: '/docs/os4/general',
        permanent: true,
      },
      {
        source: '/docs/os4/general/overview',
        destination: '/docs/os4/general',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/principles',
        destination: '/docs/os4/general/principles',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/colors',
        destination: '/docs/os4/general/design-token',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/typography',
        destination: '/docs/os4/general/layout',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/spacing',
        destination: '/docs/os4/general/layout',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/elevation',
        destination: '/docs/os4/general/layout',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/motion',
        destination: '/docs/os4/general/motion',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/iconography',
        destination: '/icons',
        permanent: true,
      },
      {
        source: '/docs/os4/foundations/accessibility',
        destination: '/docs/os4/general/inclusive/accessibility',
        permanent: true,
      },

      // —— 旧组件路径 ——
      {
        source: '/docs/os4/components/actions/icon-button',
        destination: '/docs/os4/components/actions/button',
        permanent: true,
      },
      {
        source: '/docs/os4/components/actions/near-hand-menu',
        destination: '/docs/os4/components/actions/menu',
        permanent: true,
      },
      {
        source: '/docs/os4/components/navigation/bottom-nav',
        destination: '/docs/os4/components/navigation/bottom-navigation',
        permanent: true,
      },
      {
        source: '/docs/os4/components/feedback/dialog',
        destination: '/docs/os4/components/containers/dialog',
        permanent: true,
      },
      {
        source: '/docs/os4/components/feedback/snackbar',
        destination: '/docs/os4/components/containers/noticebar',
        permanent: true,
      },
      {
        source: '/docs/os4/components/containers/snackbar',
        destination: '/docs/os4/components/containers/noticebar',
        permanent: true,
      },
      {
        source: '/docs/os4/components/display/card',
        destination: '/docs/os4/components/display/list',
        permanent: true,
      },
      {
        source: '/docs/os4/components/display/empty-state',
        destination: '/docs/os4/components/display/list',
        permanent: true,
      },
      {
        source: '/docs/os4/components/inputs/radio',
        destination: '/docs/os4/components/inputs/switch',
        permanent: true,
      },
      {
        source: '/docs/os4/components/inputs/slider',
        destination: '/docs/os4/components/inputs/switch',
        permanent: true,
      },
      {
        source: '/docs/os4/components/inputs/image-picker',
        destination: '/docs/os4/components/inputs/switch',
        permanent: true,
      },
      {
        source: '/docs/os4/components/inputs/checkbox',
        destination: '/docs/os4/components/inputs/switch',
        permanent: true,
      },
      {
        source: '/docs/os4/components/inputs/text-field',
        destination: '/docs/os4/components/inputs/switch',
        permanent: true,
      },
      {
        source: '/docs/os4/components',
        destination: '/docs/os4/components/navigation/top-app-bar',
        permanent: true,
      },
      {
        source: '/docs/os4/components/feedback/progress',
        destination: '/docs/os4/system/loading-refresh',
        permanent: true,
      },
      {
        source: '/docs/os4/components/display/chip',
        destination: '/docs/os4/components/display/badge',
        permanent: true,
      },

      // —— 旧 Patterns → 系统特性 / 展示类 ——
      {
        source: '/docs/os4/patterns',
        destination: '/docs/os4/system',
        permanent: true,
      },
      {
        source: '/docs/os4/patterns/index',
        destination: '/docs/os4/system',
        permanent: true,
      },
      {
        source: '/docs/os4/patterns/empty-states',
        destination: '/docs/os4/components/display/list',
        permanent: true,
      },
      {
        source: '/docs/os4/patterns/:path*',
        destination: '/docs/os4/system',
        permanent: true,
      },

      // —— 旧 Resources 子页 → 新路径（勿再通配 /docs/os4/resources/*，会与现「资源」一级冲突）——
      {
        source: '/docs/os4/resources/design-tokens',
        destination: '/docs/os4/general/design-token',
        permanent: true,
      },
      {
        source: '/docs/os4/resources/figma-library',
        destination: '/docs/os4/best-practices',
        permanent: true,
      },
      {
        source: '/docs/os4/resources/changelog',
        destination: '/docs/os4/best-practices',
        permanent: true,
      },
      {
        source: '/docs/os4/resources/migration',
        destination: '/docs/os4/best-practices',
        permanent: true,
      },
    ];
  },
};

export default withMDX(config);
