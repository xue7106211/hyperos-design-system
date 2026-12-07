/**
 * 深色模拟：把绑定了 HyperOS 变量的颜色换成 Dark 值、写死的颜色保持不变，重新叠一遍画面，
 * 找出亮色稿里看不出来、换到深色才暴露的明显问题。
 * 1. 文字对比度：亮色下看得清，深色下对比度不够（黑底黑字、白底白字是最极端的情况）
 * 2. 固定浅色表面：背景在深色下变暗，这块表面却仍是浅色（写死的白卡片、白底弹窗）
 * 3. 表面融入背景：亮色下和背景能区分，深色下几乎同色且没有描边
 * 颜色看不清（图片、第三方库、样式、旧版变量）时不下结论。
 */
import {
  backdropOf,
  colorDistance,
  contrastRatio,
  describeSource,
  luminance,
  over,
  resolveLayer,
  toHex,
  type ColorContext,
  type Rgba,
} from '../appearance';
import type { BindableProperty, Finding } from '../types';
import type { AccuracyCheck } from './index';
import { findingFor } from './shared';

const ID = 'dark-mode';

/** 正文 4.5:1，大字 3:1（WCAG AA）；字号 ≥ 18 按大字算 */
function minContrast(fontSize: number | undefined) {
  return (fontSize ?? 14) >= 18 ? 3 : 4.5;
}

const ratio = (value: number) => `${value.toFixed(1)}:1`;

function opaque(color: Rgba, base: Rgba) {
  return over(color, base);
}

export const darkModeCheck: AccuracyCheck = {
  id: ID,
  run(props, ctx) {
    const findings: Finding[] = [];
    const colorCtx: ColorContext = { library: ctx.library, fileKey: ctx.target.fileKey };
    // 每个图层只模拟一次：取它的第一项颜色属性
    const firstProp = new Map<string, BindableProperty>();
    for (const prop of props) {
      if ((prop.category === 'text-color' || prop.category === 'fill') && !firstProp.has(prop.nodeId)) firstProp.set(prop.nodeId, prop);
    }

    for (const prop of firstProp.values()) {
      const node = ctx.nodes.raw(prop.nodeId);
      if (!node) continue;
      const layer = resolveLayer(node, colorCtx);
      const backdrop = backdropOf(prop.nodeId, ctx.nodes, colorCtx);
      const { Light: fgLight, Dark: fgDark } = layer.color;
      const { Light: bgLight, Dark: bgDark } = backdrop.color;
      if (!fgLight || !fgDark || !bgLight || !bgDark) continue;
      const behind = describeSource(backdrop.layers.at(-1)?.sources ?? []);
      const own = describeSource(layer.sources);

      // 1. 文字对比度
      if (prop.category === 'text-color') {
        if (fgLight.a < 0.05) continue;
        const need = minContrast(node.style?.fontSize);
        const light = contrastRatio(fgLight, bgLight);
        const dark = contrastRatio(fgDark, bgDark);
        // 亮色下本身就不达标的，不算深色问题
        if (light < need || dark >= need) continue;
        const severe = dark < 1.5;
        findings.push(
          findingFor(
            prop,
            ID,
            severe ? 'error' : 'warning',
            `${severe ? '深色下文字几乎看不见' : '深色下文字对比度不够'}：亮色 ${ratio(light)}，深色 ${ratio(dark)}（需要 ${need}:1）。文字用的是${own}，背后是${behind}，两者在深色下没有一起变化。`,
            {
              field: 'dark-contrast',
              current: `深色：文字 ${toHex(opaque(fgDark, bgDark))} / 背景 ${toHex(bgDark)}`,
              suggestion: '文字和背后的表面都绑定会随深浅色变化的 Semantic Token',
            },
          ),
        );
        continue;
      }

      // 只看不透明的表面；半透明的蒙层、状态层不在这里判断
      if (fgLight.a < 0.9 || fgDark.a < 0.9) continue;
      const surfaceLight = opaque(fgLight, bgLight);
      const surfaceDark = opaque(fgDark, bgDark);

      // 2. 固定浅色表面
      const pageDark = luminance(bgDark) < 0.1 && luminance(bgLight) > 0.5;
      if (pageDark && luminance(surfaceDark) > 0.6) {
        findings.push(
          findingFor(
            prop,
            ID,
            'warning',
            `深色下这块表面仍是浅色（${toHex(surfaceDark)}），背后已经变暗，会非常刺眼。表面用的是${own}，在深色下不会变化。`,
            {
              field: 'dark-surface',
              current: `深色：表面 ${toHex(surfaceDark)} / 背景 ${toHex(bgDark)}`,
              suggestion: '改用会随深浅色变化的 bg 或 fill Token',
            },
          ),
        );
        continue;
      }

      // 3. 表面融入背景
      const hasStroke = (node.strokes ?? []).some((paint) => paint.visible !== false && paint.opacity !== 0);
      const box = ctx.nodes.box(prop.nodeId);
      const sizable = !box || Math.min(box.width, box.height) >= 16;
      if (!hasStroke && sizable && colorDistance(surfaceLight, bgLight) > 0.03 && colorDistance(surfaceDark, bgDark) < 0.008) {
        findings.push(
          findingFor(
            prop,
            ID,
            'info',
            `亮色下这块表面和背景能区分开，深色下几乎同色（${toHex(surfaceDark)}），边界会消失。确认深色下是否需要描边或换一档表面 Token。`,
            {
              field: 'dark-surface',
              current: `表面：${own}；背后：${behind}`,
              confidence: 0.7,
            },
          ),
        );
      }
    }
    return findings;
  },
};
