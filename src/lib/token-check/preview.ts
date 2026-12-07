/**
 * 点位配图：每条发现记下所在屏幕和图层在屏幕里的位置。
 * 页面上只渲染一次整屏，再按这里的坐标裁出局部、画高亮框，同一屏的多条发现共用一张图。
 */
import type { NodeIndex } from './node-index';
import type { FindingPreview } from './types';

/** 裁图时四周留的上下文（设计稿像素） */
export const PREVIEW_PADDING = 60;

export function previewFor(
  nodeId: string,
  rootId: string,
  nodes: NodeIndex,
  fileKey: string,
  version?: string,
): FindingPreview | undefined {
  const box = nodes.box(nodeId);
  if (!box) return undefined;
  const screen = nodes.screen(nodeId) ?? nodes.get(rootId);
  const screenBox = screen ? nodes.box(screen.id) : undefined;
  if (!screen || !screenBox || screenBox.width <= 0 || screenBox.height <= 0) return undefined;
  const preview: FindingPreview = {
    fileKey,
    screenId: screen.id,
    screen: { width: screenBox.width, height: screenBox.height },
    box: { x: box.x - screenBox.x, y: box.y - screenBox.y, width: box.width, height: box.height },
  };
  if (version) preview.version = version;
  return preview;
}

export type CropRect = { x: number; y: number; width: number; height: number };

/** 图层外扩 padding 后、限制在屏幕范围内的裁剪区域（设计稿像素） */
export function cropRect(preview: FindingPreview, padding = PREVIEW_PADDING): CropRect {
  const { box, screen } = preview;
  const x0 = Math.max(0, box.x - padding);
  const y0 = Math.max(0, box.y - padding);
  const x1 = Math.min(screen.width, box.x + box.width + padding);
  const y1 = Math.min(screen.height, box.y + box.height + padding);
  // 图层完全在屏幕外（比如被裁掉的部分）时退回整屏
  if (x1 <= x0 || y1 <= y0) return { x: 0, y: 0, width: screen.width, height: screen.height };
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/**
 * 固定比例的裁剪区域：在 cropRect 的基础上，以图层为中心向两侧扩展到目标宽高比，
 * 碰到屏幕边缘时整体平移，保证所有缩略图同一尺寸。屏幕本身不够宽（或不够高）时取满这一边。
 */
export function fitCrop(preview: FindingPreview, aspect: number, padding = PREVIEW_PADDING): CropRect {
  const base = cropRect(preview, padding);
  const { screen } = preview;
  let width = base.width;
  let height = base.height;
  if (width / height < aspect) width = Math.min(screen.width, height * aspect);
  else height = Math.min(screen.height, width / aspect);
  const centerX = base.x + base.width / 2;
  const centerY = base.y + base.height / 2;
  const clamp = (start: number, size: number, max: number) => Math.min(Math.max(0, start), Math.max(0, max - size));
  return {
    x: clamp(centerX - width / 2, width, screen.width),
    y: clamp(centerY - height / 2, height, screen.height),
    width,
    height,
  };
}
