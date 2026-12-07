/**
 * 绑定后又被改动：颜色绑了 Token，但图层或这一层填充又设了不透明度、混合模式，
 * 画面上的颜色已经不是 Token 的值，开发照 Token 实现会对不上，深色下偏差更明显。
 */
import { extraOpacity } from '../appearance';
import type { FigmaNode, FigmaPaint } from '../figma-api-types';
import type { Finding } from '../types';
import type { AccuracyCheck } from './index';
import { boundVariable, findingFor } from './shared';

const ID = 'color-override';
const NORMAL_LAYER = new Set([undefined, 'PASS_THROUGH', 'NORMAL']);
const BLEND_LABELS: Record<string, string> = {
  MULTIPLY: '正片叠底',
  SCREEN: '滤色',
  OVERLAY: '叠加',
  DARKEN: '变暗',
  LIGHTEN: '变亮',
  COLOR_DODGE: '颜色减淡',
  COLOR_BURN: '颜色加深',
  HARD_LIGHT: '强光',
  SOFT_LIGHT: '柔光',
  DIFFERENCE: '差值',
  EXCLUSION: '排除',
  HUE: '色相',
  SATURATION: '饱和度',
  COLOR: '颜色',
  LUMINOSITY: '明度',
  LINEAR_BURN: '线性加深',
  LINEAR_DODGE: '线性减淡',
};
const blendLabel = (mode: string) => `${BLEND_LABELS[mode] ?? mode}（${mode}）`;
const pct = (value: number) => `${Math.round(value * 100)}%`;

function paintAt(node: FigmaNode, field: string): FigmaPaint | undefined {
  const match = field.match(/^(fills|strokes)\[(\d+)\]$/);
  if (!match) return undefined;
  return node[match[1] as 'fills' | 'strokes']?.[Number(match[2])];
}

export const colorOverrideCheck: AccuracyCheck = {
  id: ID,
  run(props, ctx) {
    const findings: Finding[] = [];
    for (const prop of props) {
      if (prop.category !== 'fill' && prop.category !== 'text-color' && prop.category !== 'stroke') continue;
      const name = boundVariable(prop);
      const node = ctx.nodes.raw(prop.nodeId);
      if (!name || !node) continue;
      const paint = paintAt(node, prop.field);

      // 只看纯色：比较画面透明度和 Token 自带的透明度，Token 本身半透明时 paint.opacity 小于 100% 是正常的
      if (paint?.type === 'SOLID') {
        const actualAlpha = (paint.color?.a ?? 1) * (paint.opacity ?? 1);
        const tokenLight = ctx.library.variableByName.get(name)?.resolved.Light;
        const factor = extraOpacity(actualAlpha, tokenLight);
        if (factor < 0.98) {
          findings.push(
            findingFor(
              prop,
              ID,
              'warning',
              `这一层颜色绑了 Token，填充不透明度又额外乘了 ${pct(factor)}，画面颜色已经不是 Token 的值。需要半透明时请选用自带透明度的 Token。`,
              { current: `${name}（Token ${pct(actualAlpha / factor)}，画面 ${pct(actualAlpha)}）`, field: `${prop.field}.opacity` },
            ),
          );
        }
      }
      if (paint?.blendMode && paint.blendMode !== 'NORMAL') {
        findings.push(
          findingFor(prop, ID, 'warning', `这一层颜色绑了 Token，又设置了混合模式 ${blendLabel(paint.blendMode)}，实际呈现的颜色和 Token 不一致。`, {
            current: name,
            field: `${prop.field}.blendMode`,
          }),
        );
      }
      // 图层级的设置对整个图层生效，同一图层只报一次（field 固定，引擎按 checkId + 节点 + 字段去重）
      if ((node.opacity ?? 1) < 0.999) {
        findings.push(
          findingFor(
            prop,
            ID,
            'warning',
            `图层不透明度是 ${pct(node.opacity!)}，叠在已绑定的 Token 颜色上，画面颜色已经不是 Token 的值，深色下偏差更明显。禁用等状态请改用对应状态的 Token（如 *_disabled）。`,
            { current: name, field: 'opacity' },
          ),
        );
      }
      if (!NORMAL_LAYER.has(node.blendMode)) {
        findings.push(
          findingFor(prop, ID, 'warning', `图层设置了混合模式 ${blendLabel(node.blendMode!)}，叠在已绑定的 Token 颜色上，实际呈现的颜色和 Token 不一致。`, {
            current: name,
            field: 'blendMode',
          }),
        );
      }
    }
    return findings;
  },
};
