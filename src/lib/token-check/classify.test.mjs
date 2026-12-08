import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import './__fixtures__/setup.mjs';

const { classifyNode } = await import('./classify.ts');

const ctx = (node) => ({
  parent: null,
  isRoot: false,
  entry: { document: node, components: {}, componentSets: {}, styles: {} },
  kitKeys: new Set(),
  kitNames: new Set(),
  statsCache: new WeakMap(),
  insidePossibleIllustration: false,
});

const shape = (id, type) => ({ id, name: `${type} ${id}`, type });

describe('插图判定', () => {
  it('单个路径矢量（单路径图标）视为插图', () => {
    const node = shape('1', 'VECTOR');
    assert.equal(classifyNode(node, ctx(node)).reason, 'illustration');
    const frame = { id: '2', name: 'Frame 12', type: 'FRAME', children: [shape('3', 'VECTOR')] };
    assert.equal(classifyNode(frame, ctx(frame)).reason, 'illustration');
  });

  it('单独出现的矩形、线条仍按 UI 统计', () => {
    for (const type of ['RECTANGLE', 'LINE', 'ELLIPSE']) {
      const node = shape('1', type);
      assert.equal(classifyNode(node, ctx(node)).kind, 'included', type);
    }
  });

  it('布尔运算组合的图形视为插图，即使由矩形拼成', () => {
    const node = { id: '1', name: 'Union', type: 'BOOLEAN_OPERATION', children: [shape('2', 'RECTANGLE'), shape('3', 'RECTANGLE')] };
    assert.equal(classifyNode(node, ctx(node)).reason, 'illustration');
  });

  it('含布尔运算的容器按一个路径矢量统计', () => {
    const union = { id: '2', name: 'Union', type: 'BOOLEAN_OPERATION', children: [shape('3', 'RECTANGLE'), shape('4', 'RECTANGLE')] };
    const node = { id: '1', name: '关闭', type: 'FRAME', children: [union, shape('5', 'VECTOR')] };
    assert.equal(classifyNode(node, ctx(node)).reason, 'illustration');
  });

  it('路径矢量组成的图形视为插图', () => {
    const node = { id: '1', name: 'Group', type: 'GROUP', children: [shape('2', 'VECTOR'), shape('3', 'VECTOR')] };
    assert.equal(classifyNode(node, ctx(node)).reason, 'illustration');
  });

  it('路径矢量为主、混有圆形的图标视为插图（基础形状不重复计入其他叶子）', () => {
    const node = {
      id: '1',
      name: '时钟',
      type: 'GROUP',
      children: [shape('2', 'VECTOR'), shape('3', 'VECTOR'), shape('4', 'ELLIPSE')],
    };
    assert.equal(classifyNode(node, ctx(node)).reason, 'illustration');
  });

  it('矩形和圆拼出的控件（滑条轨道）不视为插图', () => {
    const node = {
      id: '1',
      name: 'Slider-Track',
      type: 'COMPONENT_SET',
      children: [shape('2', 'RECTANGLE'), shape('3', 'RECTANGLE'), shape('4', 'ELLIPSE')],
    };
    assert.equal(classifyNode(node, ctx(node)).kind, 'included');
  });

  it('含自动布局的矢量容器不视为插图', () => {
    const node = {
      id: '1',
      name: 'Steps',
      type: 'FRAME',
      layoutMode: 'HORIZONTAL',
      children: [shape('2', 'VECTOR'), shape('3', 'VECTOR')],
    };
    assert.equal(classifyNode(node, ctx(node)).kind, 'included');
  });
});

describe('状态栏特例', () => {
  const instanceCtx = (node, component, set) => ({
    ...ctx(node),
    entry: {
      document: node,
      components: { c1: component },
      componentSets: set ? { s1: set } : {},
      styles: {},
    },
  });

  it('组件集名为「状态栏」的实例按 MIUIX 组件排除，即使 key 不在 Kit 里', () => {
    const node = { id: '1', name: 'Status', type: 'INSTANCE', componentId: 'c1', children: [] };
    const result = classifyNode(node, instanceCtx(node, { key: 'old', name: '类型=深色', componentSetId: 's1' }, { key: 'old-set', name: '状态栏' }));
    assert.equal(result.reason, 'miuix-instance');
  });

  it('名称只是包含「状态栏」的业务组件照常统计', () => {
    const node = { id: '1', name: '状态栏', type: 'INSTANCE', componentId: 'c1', children: [{ id: '2', name: 'Label', type: 'TEXT' }] };
    const result = classifyNode(node, instanceCtx(node, { key: 'biz', name: '笔记状态栏提示' }));
    assert.equal(result.kind, 'included');
  });
});
