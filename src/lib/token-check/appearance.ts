/**
 * 模拟画面颜色：按 Light / Dark 模式解析图层填充，并找出一个图层背后实际叠着的颜色。
 * 设计稿通常只画亮色；绑定了 HyperOS 变量的颜色在深色下换成 Dark 值，写死的颜色保持不变。
 *
 * 简化：
 * - 只看纯色和渐变（渐变取色标平均）；图片、视频等填充视为「看不清」，判断不了就不报
 * - 忽略混合模式、模糊、裁切和阴影；混合模式由 color-override 检查单独提示
 * - 背后的颜色只取「包含该图层中心点」的祖先和祖先之前的兄弟图层，不展开兄弟图层的子树
 */
import type { FigmaColor, FigmaNode, FigmaPaint } from './figma-api-types';
import { lookupVariable, type LibraryIndex } from './library';
import type { NodeIndex } from './node-index';
import { parseColor, toOklab } from './nearest';
import { collectAliases } from './properties';
import { isModeInvariant, tokenShortName } from './token-roles';

export type Mode = 'Light' | 'Dark';
export const MODES: Mode[] = ['Light', 'Dark'];

export type Rgba = { r: number; g: number; b: number; a: number };

/** 颜色来源：HyperOS 变量（深色会换值）、写死（深浅色相同）、看不清（旧变量、第三方库、样式、图片） */
export type PaintSource =
  | { kind: 'token'; name: string; invariant: boolean }
  | { kind: 'fixed' }
  | { kind: 'unknown' };

export type ResolvedLayer = {
  node: FigmaNode;
  /** 该模式下所有可见填充叠在一起、再乘图层不透明度后的颜色；看不清时为 null */
  color: Record<Mode, Rgba | null>;
  sources: PaintSource[];
};

export type ColorContext = { library: LibraryIndex; fileKey: string };

const TRANSPARENT: Rgba = { r: 0, g: 0, b: 0, a: 0 };
/** 什么都没垫时的页面底色 */
export const PAGE_BASE: Record<Mode, Rgba> = {
  Light: { r: 1, g: 1, b: 1, a: 1 },
  Dark: { r: 0, g: 0, b: 0, a: 1 },
};

export function over(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a + bottom.a * (1 - top.a);
  if (a <= 0) return TRANSPARENT;
  const mix = (t: number, b: number) => (t * top.a + b * bottom.a * (1 - top.a)) / a;
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a };
}

const fromFigma = (color: FigmaColor, opacity = 1): Rgba => ({ r: color.r, g: color.g, b: color.b, a: (color.a ?? 1) * opacity });

/* ---------- 单个 paint ---------- */

type PaintColor = { color: Record<Mode, Rgba | null>; source: PaintSource };

/**
 * 画面透明度相对 Token 自带透明度的额外倍数（按 Light 值算，设计稿默认画亮色）。
 * Figma 绑定带透明度的颜色变量时，会把变量的透明度写进 paint.opacity，
 * 所以 paint.opacity = 30% 而 Token 本身就是 30% 时，额外倍数是 1，并没有另外调。
 */
export function extraOpacity(actualAlpha: number, tokenLight: string | number | boolean | undefined): number {
  const parsed = typeof tokenLight === 'string' ? parseColor(tokenLight) : null;
  if (!parsed || parsed.a <= 0) return 1;
  return Math.min(1, actualAlpha / parsed.a);
}

function colorFromAliases(aliases: { id: string }[], actual: Rgba | null, ctx: ColorContext): PaintColor {
  if (!aliases.length) return { color: { Light: actual, Dark: actual }, source: { kind: 'fixed' } };
  for (const alias of aliases) {
    const variable = lookupVariable(ctx.library, alias.id, ctx.fileKey);
    if (!variable || variable.type !== 'COLOR') continue;
    const factor = actual ? extraOpacity(actual.a, variable.resolved.Light) : 1;
    const resolve = (mode: Mode) => {
      const raw = variable.resolved[mode];
      const parsed = typeof raw === 'string' ? parseColor(raw) : null;
      return parsed ? { ...parsed, a: parsed.a * factor } : actual;
    };
    return {
      color: { Light: resolve('Light'), Dark: resolve('Dark') },
      source: { kind: 'token', name: variable.name, invariant: isModeInvariant(variable) },
    };
  }
  // 旧版 Kit 变量、第三方库变量：深色下的取值不在快照里
  return { color: { Light: actual, Dark: null }, source: { kind: 'unknown' } };
}

function averageStops(paint: FigmaPaint): Rgba | null {
  const stops = paint.gradientStops ?? [];
  if (!stops.length) return null;
  const sum = stops.reduce(
    (acc, stop) => ({ r: acc.r + stop.color.r, g: acc.g + stop.color.g, b: acc.b + stop.color.b, a: acc.a + (stop.color.a ?? 1) }),
    { r: 0, g: 0, b: 0, a: 0 },
  );
  const n = stops.length;
  return { r: sum.r / n, g: sum.g / n, b: sum.b / n, a: sum.a / n };
}

/** 一个 paint 在两种模式下的颜色。`fieldAliases` 是节点 boundVariables.fills[i] 上的绑定 */
export function resolvePaint(
  paint: FigmaPaint,
  fieldAliases: { id: string }[],
  ctx: ColorContext,
): PaintColor {
  const opacity = paint.opacity ?? 1;
  if (paint.type === 'SOLID') {
    const actual = paint.color ? fromFigma(paint.color, opacity) : null;
    return colorFromAliases([...fieldAliases, ...collectAliases(paint.boundVariables)], actual, ctx);
  }
  if (paint.type.startsWith('GRADIENT_')) {
    const stops = paint.gradientStops ?? [];
    const resolved = stops.map((stop) => colorFromAliases(collectAliases(stop.boundVariables), fromFigma(stop.color), ctx));
    const average = (mode: Mode): Rgba | null => {
      if (!resolved.length || resolved.some((stop) => !stop.color[mode])) return mode === 'Light' ? averageStops(paint) : null;
      const colors = resolved.map((stop) => stop.color[mode]!);
      const n = colors.length;
      const sum = colors.reduce((acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b, a: acc.a + c.a }), TRANSPARENT);
      return { r: sum.r / n, g: sum.g / n, b: sum.b / n, a: (sum.a / n) * opacity };
    };
    const token = resolved.find((stop) => stop.source.kind === 'token')?.source;
    const unknown = resolved.some((stop) => stop.source.kind === 'unknown');
    return {
      color: { Light: average('Light'), Dark: average('Dark') },
      source: unknown ? { kind: 'unknown' } : (token ?? { kind: 'fixed' }),
    };
  }
  // 图片、视频、表情等：看不清
  return { color: { Light: null, Dark: null }, source: { kind: 'unknown' } };
}

function fieldAliasesAt(node: FigmaNode, field: 'fills' | 'strokes', index: number): { id: string }[] {
  const value = node.boundVariables?.[field];
  return Array.isArray(value) ? collectAliases(value[index]) : [];
}

/* ---------- 图层 ---------- */

export function isPaintVisible(paint: FigmaPaint): boolean {
  return paint.visible !== false && paint.opacity !== 0;
}

/**
 * 图层所有可见填充叠在一起的颜色。用了填充样式时，样式在深色下的取值不在快照里，深色视为看不清。
 * 没有可见填充时返回透明（不挡住背后的颜色）。
 */
export function resolveLayer(node: FigmaNode, ctx: ColorContext, field: 'fills' | 'strokes' = 'fills'): ResolvedLayer {
  const paints = (node[field] ?? []).map((paint, index) => ({ paint, index })).filter(({ paint }) => isPaintVisible(paint));
  const styled = !!node.styles?.[field === 'fills' ? 'fill' : 'stroke'];
  const sources: PaintSource[] = [];
  const color: Record<Mode, Rgba | null> = { Light: TRANSPARENT, Dark: TRANSPARENT };
  for (const { paint, index } of paints) {
    const resolved = resolvePaint(paint, fieldAliasesAt(node, field, index), ctx);
    const source: PaintSource = styled && resolved.source.kind === 'fixed' ? { kind: 'unknown' } : resolved.source;
    sources.push(source);
    for (const mode of MODES) {
      const paintColor = styled && source.kind === 'unknown' && mode === 'Dark' ? null : resolved.color[mode];
      const below = color[mode];
      color[mode] = paintColor && below ? over(paintColor, below) : null;
    }
  }
  const layerOpacity = node.opacity ?? 1;
  for (const mode of MODES) {
    const c = color[mode];
    if (c) color[mode] = { ...c, a: c.a * layerOpacity };
  }
  return { node, color, sources };
}

/* ---------- 背后的颜色 ---------- */

function center(node: FigmaNode) {
  const box = node.absoluteBoundingBox;
  return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
}

function contains(node: FigmaNode, point: { x: number; y: number }) {
  const box = node.absoluteBoundingBox;
  return !!box && point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
}

export type Backdrop = {
  color: Record<Mode, Rgba | null>;
  /** 从下到上参与叠色的图层；最后一个就是紧贴在目标背后的那层 */
  layers: ResolvedLayer[];
};

/**
 * 按绘制顺序（祖先先画，同级里排在前面的先画）收集目标背后、覆盖其中心点的图层，叠出两种模式下的背景色。
 * 某一层看不清时，除非上面有不透明的已知图层盖住它，否则该模式返回 null。
 */
export function backdropOf(nodeId: string, nodes: NodeIndex, ctx: ColorContext): Backdrop {
  const target = nodes.raw(nodeId);
  const chain = [...nodes.parents(nodeId)].reverse().map((info) => nodes.raw(info.id)!).filter(Boolean);
  const point = target ? center(target) : null;
  const ordered: FigmaNode[] = [];
  const path = target ? [...chain, target] : chain;
  for (let i = 0; i < chain.length; i += 1) {
    const ancestor = chain[i];
    ordered.push(ancestor);
    const next = path[i + 1];
    if (!point || !next) continue;
    for (const child of ancestor.children ?? []) {
      if (child.id === next.id) break;
      if (child.visible === false || child.opacity === 0) continue;
      if (contains(child, point)) ordered.push(child);
    }
  }

  const layers: ResolvedLayer[] = [];
  const color: Record<Mode, Rgba | null> = { ...PAGE_BASE };
  for (const node of ordered) {
    if (node.visible === false) continue;
    // 区块（SECTION）是画布组织，不是界面
    if (node.type === 'SECTION') continue;
    const layer = resolveLayer(node, ctx);
    const hasPaint = layer.sources.length > 0;
    if (!hasPaint) continue;
    layers.push(layer);
    for (const mode of MODES) {
      const c = layer.color[mode];
      const below = color[mode];
      if (!c) color[mode] = null;
      else if (c.a >= 0.999) color[mode] = c;
      else color[mode] = below ? over(c, below) : null;
    }
  }
  // 背后什么都没画（直接放在画布上）：不知道它会放在什么底色上，不下结论
  if (!layers.length) return { color: { Light: null, Dark: null }, layers };
  return { color, layers };
}

/* ---------- 度量 ---------- */

function channel(c: number) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(color: Rgba): number {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** WCAG 对比度；前景先叠到背景上 */
export function contrastRatio(foreground: Rgba, background: Rgba): number {
  const fg = over(foreground, background);
  const [l1, l2] = [luminance(fg), luminance(background)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** OKLab 距离（不透明色） */
export function colorDistance(x: Rgba, y: Rgba): number {
  const [l1, a1, b1] = toOklab(x);
  const [l2, a2, b2] = toOklab(y);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export function toHex(color: Rgba): string {
  const ch = (v: number) =>
    Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  const hex = `#${ch(color.r)}${ch(color.g)}${ch(color.b)}`.toUpperCase();
  return color.a < 0.995 ? `${hex} ${Math.round(color.a * 100)}%` : hex;
}

/** 写给设计师的颜色来源描述：「Token miuix_sys_…」「写死的颜色」 */
export function describeSource(sources: PaintSource[]): string {
  const token = sources.find((source): source is Extract<PaintSource, { kind: 'token' }> => source.kind === 'token');
  if (token) return token.invariant ? `${tokenShortName(token.name)}（深浅色相同）` : tokenShortName(token.name);
  if (sources.some((source) => source.kind === 'fixed')) return '写死的颜色';
  return '未知来源';
}

/** 两种模式下颜色是否变化 */
export function changesWithMode(color: Record<Mode, Rgba | null>): boolean {
  const { Light, Dark } = color;
  return !!Light && !!Dark && colorDistance(over(Light, PAGE_BASE.Light), over(Dark, PAGE_BASE.Light)) > 0.005;
}
