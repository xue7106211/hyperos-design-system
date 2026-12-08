/**
 * 设计稿画板识别：链接指向整页、Section 或装着多屏的展板 Frame 时，
 * 只统计里面的设计稿画板，画板外的标题、分隔线、说明、组件定义区一律忽略。
 *
 * 画板 = 宽或高等于 HyperOS 设备屏幕尺寸的 Frame / 组件 / 实例。
 * 只看画板外侧：画板内部的内容照常统计（内部的标注仍由 classify 的名称规则处理）。
 */
import { ANNOTATION_NAME } from './classify';
import type { FigmaNode } from './figma-api-types';

/** 手机 392、外屏 452、Q18 654 / 925、pad 949 / 1422 */
export const SCREEN_SIZES = [392, 452, 654, 925, 949, 1422];

const BOARD_TYPES = new Set(['FRAME', 'COMPONENT', 'INSTANCE']);
/** 可以往下找画板的分组容器 */
const GROUPING_TYPES = new Set(['CANVAS', 'SECTION', 'GROUP', 'FRAME']);

const matchesScreen = (value: number | undefined) =>
  value !== undefined && SCREEN_SIZES.some((size) => Math.abs(value - size) < 0.5);

export function isScreenBoard(node: FigmaNode): boolean {
  const box = node.absoluteBoundingBox;
  if (!BOARD_TYPES.has(node.type) || !box) return false;
  return matchesScreen(box.width) || matchesScreen(box.height);
}

export type BoardLayout = {
  /** 设计稿画板 */
  boards: Set<string>;
  /** 只起分组作用的容器（页面、Section、展板）：自身属性不统计，向下继续找 */
  containers: Set<string>;
  /** 画板外的内容：整棵子树忽略 */
  outside: Set<string>;
};

/** 找出子树里的画板；找到返回 true */
function collect(node: FigmaNode, layout: BoardLayout): boolean {
  let found = false;
  const outside: string[] = [];
  for (const child of node.children ?? []) {
    if (child.visible === false) continue;
    // 名字像说明（「交互说明」「标注」）的图层即使是屏幕尺寸，也按画板外处理，不往里找
    if (ANNOTATION_NAME.test(child.name)) {
      outside.push(child.id);
    } else if (isScreenBoard(child)) {
      layout.boards.add(child.id);
      found = true;
    } else if (GROUPING_TYPES.has(child.type) && collect(child, layout)) {
      layout.containers.add(child.id);
      found = true;
    } else {
      outside.push(child.id);
    }
  }
  // 没有画板的容器整块算画板外，由上一层记录，不再逐个记它的子级
  if (found) for (const id of outside) layout.outside.add(id);
  return found;
}

/**
 * 根节点本身就是一屏（或是组件、普通图层）时返回 null，按原来的方式整体检查。
 * 根是分组容器、里面却一个画板都没有时也返回 null，由调用方提示。
 */
export function detectBoards(root: FigmaNode): BoardLayout | null {
  if (isScreenBoard(root) || !GROUPING_TYPES.has(root.type)) return null;
  const layout: BoardLayout = { boards: new Set(), containers: new Set([root.id]), outside: new Set() };
  return collect(root, layout) ? layout : null;
}

/** 写给设计师的忽略原因 */
export function outsideDetail(node: FigmaNode): string {
  const annotation = node.name.match(ANNOTATION_NAME);
  if (annotation) return `画板外的说明，名称含「${annotation[0]}」`;
  if (node.type === 'TEXT') return '画板外的说明文字';
  if (node.type === 'SECTION') return '画板外的区块，里面没有设计稿画板（如组件定义区）';
  if (node.type === 'LINE' || node.type === 'VECTOR') return '画板外的分隔线 / 标注线';
  const box = node.absoluteBoundingBox;
  const size = box ? `${Math.round(box.width)}×${Math.round(box.height)}` : '';
  return `画板外的${node.type === 'COMPONENT_SET' ? '组件定义' : '图层'}${size ? `（${size}，不是设备屏幕尺寸）` : ''}`;
}
