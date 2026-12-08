/**
 * 从 HyperOS Token 名读出用途。依据是库里的分组和命名（见 tokens/figma/hyperos-design-token.snapshot.json）：
 * - 间距：gap/horizontal|vertical、padding/horizontal|vertical/container|control、margin、safe_area/bottom
 * - 颜色：text、fill、bg、stroke、mask；Component Token 名里同样带这些片段（如 `miuix_comp_button_color_fill_*`）
 */
import type { LibraryIndex } from './library';
import type { SnapshotVariable } from './types';

export type Axis = 'horizontal' | 'vertical';

export type SpacingRole =
  | { kind: 'gap'; axis?: Axis }
  | { kind: 'padding'; axis: Axis; level: 'container' | 'control' }
  | { kind: 'margin' }
  | { kind: 'safe-area' };

/** Semantic / Component 间距 Token 的用途；Reference 数值（number/space）和认不出的名字返回 null */
export function spacingRoleOf(name: string): SpacingRole | null {
  const parts = name.split('/');
  const [group, sub, level] = parts;
  if (group === 'gap') return { kind: 'gap', axis: sub === 'horizontal' || sub === 'vertical' ? sub : undefined };
  if (group === 'padding' && (sub === 'horizontal' || sub === 'vertical') && (level === 'container' || level === 'control')) {
    return { kind: 'padding', axis: sub, level };
  }
  if (group === 'margin') return { kind: 'margin' };
  if (group === 'safe_area') return { kind: 'safe-area' };
  // Component 间距：名字里带 gap（如 miuix_comp_index_gap）
  if (/_gap(_|$)/.test(parts.at(-1) ?? '')) return { kind: 'gap' };
  return null;
}

export const spacingRoleLabels = {
  gap: 'gap（元素之间的间距）',
  padding: 'padding（内边距）',
  margin: 'margin（页面左右边距）',
  'safe-area': 'safe_area（底部安全区）',
} as const;

export type ColorRole = 'text' | 'fill' | 'bg' | 'stroke' | 'mask';

const ROLE_WORDS: Record<string, ColorRole> = {
  text: 'text',
  fill: 'fill',
  bg: 'bg',
  stroke: 'stroke',
  border: 'stroke',
  divider: 'stroke',
  mask: 'mask',
};

/**
 * 颜色 Token 的用途集合。一个 Token 可能同时带两种（`fill/neutra/miuix_sys_color_bg_neutra_enabled`），
 * 这时两种用法都算对。认不出用途（如 `miuix_comp_menu_color_arrow_*`）返回空集合，检查跳过。
 */
export function colorRolesOf(name: string): Set<ColorRole> {
  const roles = new Set<ColorRole>();
  const parts = name.split('/');
  const group = ROLE_WORDS[parts[0]];
  if (group) roles.add(group);
  for (const word of (parts.at(-1) ?? '').split('_')) {
    const role = ROLE_WORDS[word];
    if (role) roles.add(role);
  }
  return roles;
}

export const colorRoleLabels: Record<ColorRole, string> = {
  text: '文字（text）',
  fill: '填充（fill）',
  bg: '背景（bg）',
  stroke: '描边（stroke）',
  mask: '遮罩（mask）',
};

/** Light 和 Dark 取值相同：固定色（纯白、品牌色）或数值 */
export function isModeInvariant(variable: SnapshotVariable): boolean {
  const values = Object.values(variable.resolved);
  return values.every((value) => value === values[0]);
}

/** 库里满足条件、且某个模式取值等于 value 的 Semantic Token，供建议使用 */
export function semanticTokensWithValue(
  library: LibraryIndex,
  value: number,
  match: (variable: SnapshotVariable) => boolean,
  limit = 3,
): string[] {
  return library.snapshot.variables
    .filter((variable) => variable.tier === 'semantic' && !variable.hiddenFromPublishing && match(variable))
    .filter((variable) => Object.values(variable.resolved).some((v) => typeof v === 'number' && Math.abs(v - value) < 0.01))
    .map((variable) => variable.name)
    .sort()
    .slice(0, limit);
}

/** Token 名的最后一段 */
export function tokenShortName(name: string): string {
  return name.slice(name.lastIndexOf('/') + 1);
}
