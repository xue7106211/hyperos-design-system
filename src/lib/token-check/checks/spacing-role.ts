/**
 * 间距用途检查：gap、padding、margin、safe_area 不能混用，方向也要对。
 * - itemSpacing（子元素之间）→ gap，横向排列用 gap/horizontal，纵向用 gap/vertical
 * - paddingLeft / Right → padding/horizontal；页面级容器的左右两侧 → margin
 * - paddingTop / Bottom → padding/vertical；贴底容器的 paddingBottom 可以用 safe_area/bottom
 * Reference 数值（number/space）交给 reference-tier 提示，这里不重复。
 */
import type { LibraryIndex } from '../library';
import { semanticTokensWithValue, spacingRoleLabels, spacingRoleOf, type Axis, type SpacingRole } from '../token-roles';
import type { Finding } from '../types';
import type { AccuracyCheck } from './index';
import { boundVariable, findingFor, isPageLevel, touchesScreenBottom } from './shared';

const ID = 'spacing-role';

const axisOfField = (field: string): Axis => (field === 'paddingLeft' || field === 'paddingRight' ? 'horizontal' : 'vertical');
const axisLabel: Record<Axis, string> = { horizontal: '横向', vertical: '纵向' };

function suggest(library: LibraryIndex, value: number, want: (role: SpacingRole) => boolean) {
  const names = semanticTokensWithValue(library, value, (variable) => {
    const role = spacingRoleOf(variable.name);
    return !!role && want(role);
  });
  return names.length ? names.join('、') : undefined;
}

export const spacingRoleCheck: AccuracyCheck = {
  id: ID,
  run(props, ctx) {
    const findings: Finding[] = [];
    for (const prop of props) {
      if (prop.category !== 'spacing') continue;
      const name = boundVariable(prop);
      if (!name) continue;
      const role = spacingRoleOf(name);
      if (!role) continue;
      const value = Number(prop.value);
      const node = ctx.nodes.raw(prop.nodeId);
      const current = name;
      const push = (severity: Finding['severity'], message: string, want?: (role: SpacingRole) => boolean, confidence = 1) =>
        findings.push(
          findingFor(prop, ID, severity, message, {
            current,
            suggestion: want && Number.isFinite(value) ? suggest(ctx.library, value, want) : undefined,
            confidence,
          }),
        );

      if (prop.field === 'itemSpacing') {
        const axis: Axis | undefined =
          node?.layoutMode === 'HORIZONTAL' ? 'horizontal' : node?.layoutMode === 'VERTICAL' ? 'vertical' : undefined;
        if (role.kind !== 'gap') {
          push(
            'warning',
            `子元素之间的间距应使用 gap Token，这里用了 ${spacingRoleLabels[role.kind]}。`,
            (r) => r.kind === 'gap' && (!axis || !r.axis || r.axis === axis),
          );
        } else if (axis && role.axis && role.axis !== axis) {
          push(
            'warning',
            `${axisLabel[axis]}排列的间距应使用 gap/${axis}，这里用了 gap/${role.axis}。`,
            (r) => r.kind === 'gap' && r.axis === axis,
          );
        }
        continue;
      }

      const axis = axisOfField(prop.field);
      const padding = (r: SpacingRole) => r.kind === 'padding' && r.axis === axis;
      switch (role.kind) {
        case 'gap':
          push('warning', `内边距应使用 padding Token，gap 只用于子元素之间的间距。`, padding);
          break;
        case 'safe-area':
          if (prop.field !== 'paddingBottom') {
            push('warning', 'safe_area/bottom 是底部安全区，只能用在贴底容器的下内边距（paddingBottom）。', padding);
          } else if (touchesScreenBottom(prop.nodeId, ctx.nodes) === false) {
            push('info', '这个容器没有贴着屏幕底边，下内边距一般用 padding Token；safe_area/bottom 用于贴底的容器。', padding, 0.6);
          }
          break;
        case 'margin':
          if (axis === 'vertical') {
            push('warning', 'margin 是页面左右两侧的边距，上下内边距应使用 padding/vertical。', padding);
          } else if (!isPageLevel(prop.nodeId, ctx.nodes) && ctx.nodes.box(prop.nodeId)) {
            push('warning', 'margin 只用于页面级容器的左右两侧，组件内部的左右内边距应使用 padding/horizontal。', padding, 0.8);
          }
          break;
        case 'padding':
          if (role.axis !== axis) {
            push(
              'warning',
              `${prop.field} 是${axisLabel[axis]}内边距，应使用 padding/${axis}，这里用了 padding/${role.axis}。`,
              (r) => r.kind === 'padding' && r.axis === axis && r.level === role.level,
            );
          } else if (axis === 'horizontal' && isPageLevel(prop.nodeId, ctx.nodes)) {
            push('info', '这是页面级容器，左右两侧的边距应使用 margin Token。', (r) => r.kind === 'margin', 0.6);
          }
          break;
      }
    }
    return findings;
  },
};
