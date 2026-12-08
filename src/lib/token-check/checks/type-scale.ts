/**
 * 字号和行高档位是否一致：字号、行高分别绑了变量（没有套文字样式）时，
 * 按 HyperOS 文字样式里的「字号 → 行高」对照表检查，比如 14 号字应配 19 的行高，配了 24 就是错档。
 * 套了 HyperOS 文字样式的图层，样式本身保证一致，不检查。
 */
import type { LibraryIndex } from '../library';
import { collectAliases } from '../properties';
import type { Finding } from '../types';
import type { AccuracyCheck } from './index';
import { findingFor } from './shared';

const ID = 'type-scale';

/** 字号 → 文字样式里出现过的行高（AUTO 不参与） */
export function lineHeightTable(library: LibraryIndex): Map<number, Set<number>> {
  const table = new Map<number, Set<number>>();
  for (const style of library.snapshot.styles) {
    if (style.styleType !== 'TEXT' || !style.font || typeof style.font.lineHeight !== 'number') continue;
    const set = table.get(style.font.size) ?? new Set<number>();
    set.add(style.font.lineHeight);
    table.set(style.font.size, set);
  }
  return table;
}

const round = (value: number) => Math.round(value * 100) / 100;

export const typeScaleCheck: AccuracyCheck = {
  id: ID,
  run(props, ctx) {
    const findings: Finding[] = [];
    let table: Map<number, Set<number>> | null = null;
    for (const prop of props) {
      if (prop.category !== 'typography' || prop.state !== 'hyperos' || prop.token?.kind !== 'variable') continue;
      const node = ctx.nodes.raw(prop.nodeId);
      const style = node?.style;
      if (!node || !style || node.styles?.text) continue;
      const bound = node.boundVariables ?? {};
      if (!collectAliases(bound.fontSize).length && !collectAliases(bound.lineHeight).length) continue;
      const size = style.fontSize;
      const lineHeight = style.lineHeightPx;
      if (size === undefined || lineHeight === undefined || style.lineHeightUnit === 'INTRINSIC_%') continue;
      table ??= lineHeightTable(ctx.library);
      const expected = table.get(round(size));
      if (!expected?.size || [...expected].some((value) => Math.abs(value - lineHeight) < 0.5)) continue;
      const want = [...expected].sort((a, b) => a - b);
      findings.push(
        findingFor(
          prop,
          ID,
          'warning',
          `${round(size)} 号字配了 ${round(lineHeight)} 的行高，和 HyperOS 文字样式的档位不一致（${round(size)} 号字的行高是 ${want.join(' 或 ')}）。建议直接套用对应的文字样式。`,
          { current: `${round(size)}/${round(lineHeight)}`, suggestion: `${round(size)}/${want[0]}` },
        ),
      );
    }
    return findings;
  },
};
