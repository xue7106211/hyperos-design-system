import type { FigmaNode } from './figma-api-types';

export type NodeInfo = {
  id: string;
  name: string;
  type: string;
  parentId: string | null;
  childIds: string[];
  /** TEXT 节点的文字内容 */
  characters?: string;
};

export type Box = { x: number; y: number; width: number; height: number };

/** 单个检查目标内的节点索引，供准确性检查读取上下文 */
export type NodeIndex = {
  get(id: string): NodeInfo | undefined;
  /** 原始 Figma 节点（含填充、透明度、坐标），供需要看画面的检查使用 */
  raw(id: string): FigmaNode | undefined;
  /** 画布坐标；接口没给时为 undefined */
  box(id: string): Box | undefined;
  /** 由近到远的祖先链（不含自身） */
  parents(id: string): NodeInfo[];
  /** 同一父级下的其他节点 */
  siblings(id: string): NodeInfo[];
  /** 节点自身或子树中的文字内容，按出现顺序拼接 */
  text(id: string): string;
  /**
   * 节点所在的屏幕：自身或祖先里最外层的 Frame（检查目标的根是 Frame 时就是根）。
   * 用来判断「页面级容器」「贴底」这类和屏幕相关的规则。
   */
  screen(id: string): NodeInfo | undefined;
};

export function createNodeIndex(root: FigmaNode, boards?: ReadonlySet<string>): NodeIndex {
  const byId = new Map<string, NodeInfo>();
  const rawById = new Map<string, FigmaNode>();
  const stack: { node: FigmaNode; parentId: string | null }[] = [{ node: root, parentId: null }];
  while (stack.length) {
    const { node, parentId } = stack.pop()!;
    const children = node.children ?? [];
    rawById.set(node.id, node);
    byId.set(node.id, {
      id: node.id,
      name: node.name,
      type: node.type,
      parentId,
      childIds: children.map((child) => child.id),
      characters: node.characters,
    });
    for (let i = children.length - 1; i >= 0; i -= 1) stack.push({ node: children[i], parentId: node.id });
  }

  const index: NodeIndex = {
    get: (id) => byId.get(id),
    raw: (id) => rawById.get(id),
    box(id) {
      const box = rawById.get(id)?.absoluteBoundingBox;
      return box ? { x: box.x, y: box.y, width: box.width, height: box.height } : undefined;
    },
    parents(id) {
      const chain: NodeInfo[] = [];
      let current = byId.get(id)?.parentId;
      while (current) {
        const info = byId.get(current);
        if (!info) break;
        chain.push(info);
        current = info.parentId;
      }
      return chain;
    },
    siblings(id) {
      const parentId = byId.get(id)?.parentId;
      const parent = parentId ? byId.get(parentId) : undefined;
      if (!parent) return [];
      return parent.childIds.filter((childId) => childId !== id).map((childId) => byId.get(childId)!);
    },
    text(id) {
      const parts: string[] = [];
      const visit = (nodeId: string) => {
        const info = byId.get(nodeId);
        if (!info) return;
        if (info.characters) parts.push(info.characters);
        info.childIds.forEach(visit);
      };
      visit(id);
      return parts.join(' ');
    },
    screen(id) {
      const self = byId.get(id);
      if (!self) return undefined;
      const chain = [self, ...index.parents(id)];
      // 识别过画板时以画板为屏幕，外层的页面、展板不算
      if (boards?.size) return chain.find((info) => boards.has(info.id));
      for (let i = chain.length - 1; i >= 0; i -= 1) {
        if (chain[i].type === 'FRAME' || chain[i].type === 'COMPONENT') return chain[i];
      }
      return undefined;
    },
  };
  return index;
}
