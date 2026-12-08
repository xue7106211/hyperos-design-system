import { getTokenCheckConfig } from '@/lib/token-check/config';
import { handlePreview } from '@/lib/token-check/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  const result = await handlePreview(new URL(req.url).searchParams, { config: getTokenCheckConfig() });
  return Response.json(result.body, { status: result.status });
}
