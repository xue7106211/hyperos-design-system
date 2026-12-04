import { source } from '@/lib/source';
import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';
import { generate as DefaultImage } from 'fumadocs-ui/og';
import { appName } from '@/lib/shared';

/**
 * 不在 `next build` 里预渲染。
 * next/og 会按标题里的中文去拉 fonts.googleapis.com；构建机访问不到时，
 * 每个 OG 图都会卡住并拖垮同批文档页的 60 秒静态生成时限。
 * 分享图改在首次请求时生成。
 */
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: RouteContext<'/og/docs/[...slug]'>) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));
  if (!page) notFound();

  return new ImageResponse(
    <DefaultImage title={page.data.title} description={page.data.description} site={appName} />,
    {
      width: 1200,
      height: 630,
    },
  );
}
