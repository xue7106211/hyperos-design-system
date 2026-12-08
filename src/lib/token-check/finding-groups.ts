/**
 * 准确性发现的聚合：先按检查类型分组，组内再把「同一问题、同一 Token、同一建议」归成一条，
 * 改一处 Token 绑定就能修好整组。图层数多的排前面。
 * 组内再把「同类 UI」合成一处：同一组件的多个实例（日历里的每一格、列表里的每一行）
 * 图层路径的名字完全相同，问题也相同，只需提示一次。
 */
import { ACCURACY_CHECKS } from './checks/index';
import type { Finding, FindingSeverity } from './types';

export type FindingGroup = {
  key: string;
  checkId: string;
  severity: FindingSeverity;
  /** 组内第一条的说明；同组其他图层的说明不同（如对比度数值）时在图层行里单独显示 */
  message: string;
  /** 字段归类：fills[0] / fills[1] 视为同一种 */
  field: string;
  current?: string;
  suggestion?: string;
  confidence: number;
  findings: Finding[];
  /** 按同类 UI 合并后的列表；每项第一条作代表 */
  ui: SameUi[];
};

export type SameUi = { key: string; representative: Finding; findings: Finding[] };

export type CheckSection = {
  checkId: string;
  total: number;
  /** 合并同类 UI 后的处数 */
  uiTotal: number;
  /** 组内最严重的级别 */
  severity: FindingSeverity;
  groups: FindingGroup[];
};

const SEVERITY_RANK: Record<FindingSeverity, number> = { error: 0, warning: 1, info: 2 };
const CHECK_ORDER = ACCURACY_CHECKS.map((check) => check.id);

const normalizeField = (field: string) => field.replace(/\[\d+\]/g, '');

/**
 * 同类 UI：同一检查目标里，从根到图层的名字路径完全相同。
 * 组件实例的内部图层 id 各不相同（不同变体的主组件 id 也不同），但名字路径一致。
 */
export const sameUiKey = (finding: Finding) => `${finding.targetIndex ?? ''}|${finding.path.join('\u0001')}`;

export function mergeSameUi(findings: Finding[]): SameUi[] {
  const map = new Map<string, SameUi>();
  for (const finding of findings) {
    const key = sameUiKey(finding);
    const entry = map.get(key);
    if (entry) entry.findings.push(finding);
    else map.set(key, { key, representative: finding, findings: [finding] });
  }
  return [...map.values()];
}

export function groupFindings(findings: Finding[]): CheckSection[] {
  const sections = new Map<string, Map<string, FindingGroup>>();
  for (const finding of findings) {
    const field = normalizeField(finding.field);
    const key = [finding.checkId, finding.severity, field, finding.current ?? '', finding.suggestion ?? ''].join('|');
    const groups = sections.get(finding.checkId) ?? new Map<string, FindingGroup>();
    sections.set(finding.checkId, groups);
    const group = groups.get(key);
    if (group) {
      group.findings.push(finding);
      group.confidence = Math.min(group.confidence, finding.confidence);
    } else {
      groups.set(key, {
        key,
        checkId: finding.checkId,
        severity: finding.severity,
        message: finding.message,
        field,
        current: finding.current,
        suggestion: finding.suggestion,
        confidence: finding.confidence,
        findings: [finding],
        ui: [],
      });
    }
  }

  const rankOf = (id: string) => {
    const index = CHECK_ORDER.indexOf(id);
    return index === -1 ? CHECK_ORDER.length : index;
  };
  return [...sections.entries()]
    .map(([checkId, groups]) => {
      for (const group of groups.values()) group.ui = mergeSameUi(group.findings);
      const list = [...groups.values()].sort(
        (a, b) =>
          SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
          b.ui.length - a.ui.length ||
          b.findings.length - a.findings.length ||
          a.key.localeCompare(b.key),
      );
      return {
        checkId,
        total: list.reduce((sum, group) => sum + group.findings.length, 0),
        uiTotal: list.reduce((sum, group) => sum + group.ui.length, 0),
        severity: list.reduce<FindingSeverity>(
          (worst, group) => (SEVERITY_RANK[group.severity] < SEVERITY_RANK[worst] ? group.severity : worst),
          'info',
        ),
        groups: list,
      };
    })
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || rankOf(a.checkId) - rankOf(b.checkId));
}

/** 合并同类 UI 后的处数；标题和导出都用这个口径，括号里再注明图层数 */
export function uiCount(sections: readonly CheckSection[]): number {
  return sections.reduce((sum, section) => sum + section.uiTotal, 0);
}
