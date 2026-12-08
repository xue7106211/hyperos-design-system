/**
 * 圆角和元素尺寸是否匹配（只看绑定了 HyperOS 圆角 Token 的图层）：
 * 1. 嵌套圆角：内层的实际圆角比包住它的外层还大
 * 2. 浮层圆角（radius_overlay_*）用在了小元素上
 * 3. 圆角超过短边一半、实际已经是胶囊形，却没用 radius_full
 * 实际圆角按 min(圆角, 短边 / 2) 计算，和 Figma 的渲染一致。
 */
import type { Box } from '../node-index';
import { tokenShortName } from '../token-roles';
import type { Finding } from '../types';
import type { AccuracyCheck } from './index';
import { boundVariable, findingFor } from './shared';

const ID = 'radius-fit';
const OVERLAY_MIN_SIDE = 200;

const effective = (radius: number, box: Box) => Math.min(radius, Math.min(box.width, box.height) / 2);

function inside(inner: Box, outer: Box) {
  return inner.x >= outer.x - 0.5 && inner.y >= outer.y - 0.5 &&
    inner.x + inner.width <= outer.x + outer.width + 0.5 && inner.y + inner.height <= outer.y + outer.height + 0.5;
}

export const radiusFitCheck: AccuracyCheck = {
  id: ID,
  run(props, ctx) {
    const findings: Finding[] = [];
    for (const prop of props) {
      if (prop.category !== 'radius' || prop.field !== 'cornerRadius') continue;
      const name = boundVariable(prop);
      const box = ctx.nodes.box(prop.nodeId);
      const radius = Number(prop.value);
      if (!name || !box || !Number.isFinite(radius)) continue;
      const short = tokenShortName(name);
      const actual = effective(radius, box);

      // 1. 嵌套圆角：找最近一个有圆角、且把它包住的祖先
      for (const parent of ctx.nodes.parents(prop.nodeId)) {
        const raw = ctx.nodes.raw(parent.id);
        const parentBox = ctx.nodes.box(parent.id);
        const parentRadius = raw?.cornerRadius ?? 0;
        if (!raw || !parentBox || parentRadius <= 0) continue;
        if (!inside(box, parentBox)) break;
        const outer = effective(parentRadius, parentBox);
        if (actual > outer + 0.5) {
          findings.push(
            findingFor(prop, ID, 'warning', `内层圆角（${Math.round(actual)}）比外层「${parent.name}」的圆角（${Math.round(outer)}）还大，嵌套时内层圆角应不大于外层。`, {
              current: name,
              field: 'nested-radius',
            }),
          );
        }
        break;
      }

      // 2. 浮层圆角用在小元素上
      if (/radius_overlay/.test(short) && Math.min(box.width, box.height) < OVERLAY_MIN_SIDE) {
        findings.push(
          findingFor(prop, ID, 'info', `${short} 是浮层（弹窗、抽屉、浮窗）的圆角，这个元素只有 ${Math.round(box.width)}×${Math.round(box.height)}。控件请用 radius_control_*，容器用 radius_container。`, {
            current: name,
            field: 'overlay-radius',
            confidence: 0.7,
          }),
        );
      }

      // 3. 实际是胶囊形
      if (!/radius_full/.test(short) && radius > Math.min(box.width, box.height) / 2 + 0.5) {
        findings.push(
          findingFor(prop, ID, 'info', `圆角 ${radius} 超过了短边的一半，画面上已经是胶囊形，开发按 ${radius} 实现时尺寸一变外形就不同。胶囊形请用 radius_full。`, {
            current: name,
            suggestion: 'radius/miuix_sys_radius_full_smooth',
            field: 'pill-radius',
            confidence: 0.8,
          }),
        );
      }
    }
    return findings;
  },
};
