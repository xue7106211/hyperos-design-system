import type { NodeIndex } from '../node-index';
import type { BindableProperty, Finding, FindingSeverity } from '../types';

/** 由属性生成一条发现；图层位置沿用属性的路径和跳转链接 */
export function findingFor(
  prop: BindableProperty,
  checkId: string,
  severity: FindingSeverity,
  message: string,
  extra: { current?: string; suggestion?: string; confidence?: number; field?: string } = {},
): Finding {
  const finding: Finding = {
    checkId,
    severity,
    nodeId: prop.nodeId,
    nodeName: prop.nodeName,
    path: prop.path,
    field: extra.field ?? prop.field,
    message,
    confidence: extra.confidence ?? 1,
    figmaUrl: prop.figmaUrl,
  };
  if (extra.current) finding.current = extra.current;
  if (extra.suggestion) finding.suggestion = extra.suggestion;
  return finding;
}

/** 绑定了 HyperOS 变量（不是样式）的属性 */
export function boundVariable(prop: BindableProperty): string | null {
  return prop.state === 'hyperos' && prop.token?.kind === 'variable' ? prop.token.name : null;
}

/** 页面级容器：屏幕本身，或宽度接近屏幕宽度的直接子级。屏幕太窄（选中的是组件）时不判 */
export function isPageLevel(nodeId: string, nodes: NodeIndex): boolean {
  const screen = nodes.screen(nodeId);
  if (!screen) return false;
  const screenBox = nodes.box(screen.id);
  const box = nodes.box(nodeId);
  if (!screenBox || !box || screenBox.width < 320) return false;
  if (screen.id === nodeId) return true;
  return nodes.get(nodeId)?.parentId === screen.id && box.width >= screenBox.width * 0.9;
}

/** 节点底边是否贴着屏幕底边 */
export function touchesScreenBottom(nodeId: string, nodes: NodeIndex): boolean | null {
  const screen = nodes.screen(nodeId);
  const screenBox = screen ? nodes.box(screen.id) : undefined;
  const box = nodes.box(nodeId);
  if (!screenBox || !box) return null;
  return box.y + box.height >= screenBox.y + screenBox.height - 1;
}
