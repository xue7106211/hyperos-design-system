/**
 * 准确性发现的聚合：先按检查类型分组，组内再把「同一问题、同一 Token、同一建议」归成一条，
 * 改一处 Token 绑定就能修好整组。图层数多的排前面。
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
};

export type CheckSection = {
  checkId: string;
  total: number;
  /** 组内最严重的级别 */
  severity: FindingSeverity;
  groups: FindingGroup[];
};

const SEVERITY_RANK: Record<FindingSeverity, number> = { error: 0, warning: 1, info: 2 };
const CHECK_ORDER = ACCURACY_CHECKS.map((check) => check.id);

const normalizeField = (field: string) => field.replace(/\[\d+\]/g, '');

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
      });
    }
  }

  const rankOf = (id: string) => {
    const index = CHECK_ORDER.indexOf(id);
    return index === -1 ? CHECK_ORDER.length : index;
  };
  return [...sections.entries()]
    .map(([checkId, groups]) => {
      const list = [...groups.values()].sort(
        (a, b) =>
          SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
          b.findings.length - a.findings.length ||
          a.key.localeCompare(b.key),
      );
      return {
        checkId,
        total: list.reduce((sum, group) => sum + group.findings.length, 0),
        severity: list.reduce<FindingSeverity>(
          (worst, group) => (SEVERITY_RANK[group.severity] < SEVERITY_RANK[worst] ? group.severity : worst),
          'info',
        ),
        groups: list,
      };
    })
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || rankOf(a.checkId) - rankOf(b.checkId));
}
