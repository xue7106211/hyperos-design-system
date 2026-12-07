import { backdropOf, changesWithMode } from '../appearance';
import type { LibraryIndex } from '../library';
import { isModeInvariant, semanticTokensWithValue, spacingRoleOf } from '../token-roles';
import type { Finding, PropertyCategory, SnapshotVariable } from '../types';
import type { AccuracyCheck } from './index';
import { findingFor } from './shared';

const MAX_SUGGESTIONS = 3;
const COLOR_CATEGORIES = new Set(['fill', 'text-color', 'stroke']);

/** 建议的 Semantic Token 必须能用在这类属性上：圆角只推 radius，间距只推间距分组 */
function fitsCategory(category: PropertyCategory, name: string): boolean {
  if (category === 'radius') return name.startsWith('radius/');
  if (category === 'spacing') return !!spacingRoleOf(name);
  return true;
}

/** Reference 数值的分组（number/space、number/radius…）和属性类别是否对得上 */
function referenceMismatch(category: PropertyCategory, name: string): string | null {
  const group = name.split('/')[1];
  if (category === 'radius' && group && group !== 'radius') return `圆角绑定了 number/${group} 分组的数值`;
  if (category === 'spacing' && group && group !== 'space') return `间距绑定了 number/${group} 分组的数值`;
  return null;
}

function lastSegment(name: string): string {
  return name.slice(name.lastIndexOf('/') + 1);
}

/** 以别名指向该 Reference Token 的 Semantic Token；指向它的模式越多越靠前 */
export function semanticAlternatives(library: LibraryIndex, referenceName: string): SnapshotVariable[] {
  const reference = library.variableByName.get(referenceName);
  const candidates = new Set([
    ...(library.semanticAliasesOf.get(referenceName) ?? []),
    ...(library.semanticAliasesOf.get(lastSegment(referenceName)) ?? []),
  ]);
  const matchCount = (variable: SnapshotVariable) =>
    Object.values(variable.aliasOf ?? {}).filter((name) => name === referenceName || name === lastSegment(referenceName)).length;
  return [...candidates]
    .filter((variable) => !reference || variable.type === reference.type)
    .sort((a, b) => matchCount(b) - matchCount(a) || a.name.localeCompare(b.name));
}

/**
 * Reference 层直用：
 * - 颜色：深浅色取值相同的 Reference 颜色（纯白、品牌色这类固定色）可以直接用；
 *   只有它背后的颜色在深色下会变，固定色和背景不再搭配时才提示。深浅色取值不同的 Reference 颜色照常提示。
 * - 数值（间距、圆角、字号）：一律提示改用 Semantic Token。
 */
export const referenceTierCheck: AccuracyCheck = {
  id: 'reference-tier',
  run(props, ctx) {
    const findings: Finding[] = [];
    for (const prop of props) {
      if (prop.state !== 'hyperos' || prop.token?.tier !== 'reference') continue;
      const variable = ctx.library.variableByName.get(prop.token.name);
      const alternatives = semanticAlternatives(ctx.library, prop.token.name)
        .filter((v) => fitsCategory(prop.category, v.name))
        .slice(0, MAX_SUGGESTIONS);
      let suggestion = alternatives.length ? alternatives.map((v) => v.name).join('、') : undefined;
      // 别名找不到合适的（比如圆角绑了 number/space），按同值从对的分组里找
      const numeric = Number(prop.value);
      if (!suggestion && Number.isFinite(numeric) && (prop.category === 'radius' || prop.category === 'spacing')) {
        const sameValue = semanticTokensWithValue(ctx.library, numeric, (v) => fitsCategory(prop.category, v.name), MAX_SUGGESTIONS);
        if (sameValue.length) suggestion = sameValue.join('、');
      }

      if (COLOR_CATEGORIES.has(prop.category) && variable && isModeInvariant(variable)) {
        const backdrop = backdropOf(prop.nodeId, ctx.nodes, { library: ctx.library, fileKey: ctx.target.fileKey });
        if (!changesWithMode(backdrop.color)) continue;
        findings.push(
          findingFor(
            prop,
            'reference-tier',
            'info',
            '用了深浅色相同的 Reference 颜色，但它背后的颜色在深色下会变。确认深色下仍然搭配；需要跟着变的话请改用 Semantic Token。',
            { current: prop.token.name, suggestion },
          ),
        );
        continue;
      }

      const mismatch = referenceMismatch(prop.category, prop.token.name);
      findings.push(
        findingFor(
          prop,
          'reference-tier',
          'warning',
          mismatch
            ? `${mismatch}，用途不对。请改用 ${prop.category === 'radius' ? 'radius' : '间距'} 分组的 Semantic Token。`
            : COLOR_CATEGORIES.has(prop.category)
            ? '直接绑定了深浅色取值不同的 Reference 颜色。业务稿应绑定 Semantic 或 Component 层 Token。'
            : '直接绑定了 Reference 层数值。业务稿应绑定 Semantic 或 Component 层 Token。',
          { current: prop.token.name, suggestion },
        ),
      );
    }
    return findings;
  },
};
