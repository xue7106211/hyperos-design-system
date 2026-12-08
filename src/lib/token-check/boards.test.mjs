import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadFixture } from './__fixtures__/setup.mjs';

const { detectBoards, isScreenBoard } = await import('./boards.ts');
const { runTokenCheck } = await import('./engine.ts');

const snapshot = loadFixture('snapshot.json');
const box = (x, y, width, height) => ({ absoluteBoundingBox: { x, y, width, height } });
const red = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0, a: 1 } }];
const screen = (id, name, x, w = 392, h = 851) => ({
  id, name, type: 'FRAME', ...box(x, 0, w, h), fills: red,
  children: [{ id: `${id}t`, name: '标题', type: 'TEXT', ...box(x + 10, 10, 100, 20), fills: red, style: { fontSize: 16 } }],
});
const label = (id, name, y) => ({ id, name, type: 'TEXT', ...box(0, y, 600, 265), fills: red, style: { fontSize: 120 } });

/** 日历 OS5 那样的整页：画板 + 大标题 + 分隔线 + 组件定义 Section */
const page = {
  id: '1:777', name: 'token刷新', type: 'CANVAS',
  children: [
    screen('2:1', '手机端', 0),
    screen('2:2', 'pad 竖屏', 500, 949, 1422),
    label('3:1', '日程视图', -400),
    { id: '3:2', name: 'Line 1', type: 'LINE', ...box(0, -50, 8441, 0), strokes: red, strokeWeight: 2 },
    { id: '3:3', name: '土象星座', type: 'FRAME', ...box(0, 2000, 368, 205), fills: red, cornerRadius: 12 },
    {
      id: '4:1', name: '控件', type: 'SECTION', ...box(3000, 0, 1487, 5320),
      children: [{ id: '4:2', name: '日程标签', type: 'COMPONENT_SET', ...box(3010, 10, 222, 276), fills: red }, label('4:3', '手机端/标题栏', 400)],
    },
    {
      id: '5:1', name: '私密笔记', type: 'SECTION', ...box(6000, 0, 3252, 2000),
      children: [screen('5:2', '首页', 6200), { id: '5:3', name: '私密空间', type: 'FRAME', ...box(6200, -20, 2852, 3), fills: red }],
    },
  ],
};

describe('detectBoards', () => {
  it('recognizes HyperOS screen sizes by width or height', () => {
    assert.ok(isScreenBoard(screen('a', 'x', 0)));
    assert.ok(isScreenBoard(screen('a', 'x', 0, 392, 2160)), '长滚动页');
    assert.ok(isScreenBoard(screen('a', 'x', 0, 1422, 949)));
    assert.ok(!isScreenBoard({ id: 'b', name: 'card', type: 'FRAME', ...box(0, 0, 368, 205) }));
    assert.ok(!isScreenBoard({ id: 'c', name: 't', type: 'TEXT', ...box(0, 0, 392, 20) }));
  });

  it('keeps boards, walks into sections, ignores everything outside', () => {
    const layout = detectBoards(page);
    assert.deepEqual([...layout.boards].sort(), ['2:1', '2:2', '5:2']);
    assert.deepEqual([...layout.containers].sort(), ['1:777', '5:1']);
    assert.deepEqual([...layout.outside].sort(), ['3:1', '3:2', '3:3', '4:1', '5:3']);
  });

  it('treats a screen-sized frame named like a note as outside', () => {
    const withNote = { ...page, children: [...page.children, screen('6:1', '交互说明', 9000)] };
    const layout = detectBoards(withNote);
    assert.ok(!layout.boards.has('6:1'));
    assert.ok(layout.outside.has('6:1'));
  });

  it('returns null for a single screen or a section without boards', () => {
    assert.equal(detectBoards(screen('a', 'x', 0)), null);
    assert.equal(detectBoards(page.children[5]), null);
  });
});

const FILE = 'DESIGNfileKey00000000000';
const report = await runTokenCheck({
    targets: [{ url: `https://www.figma.com/design/${FILE}/x?node-id=1-777`, fileKey: FILE, nodeId: '1:777' }],
    nodesResponses: { [FILE]: { nodes: { '1:777': { document: page, components: {}, styles: {} } } } },
    kitComponentKeys: ['k'],
    snapshot,
  });

describe('page and section links', () => {
  it('counts only what is inside the boards', () => {
    const nodes = new Set([...report.issues.map((i) => i.nodeId)]);
    for (const id of ['2:1t', '2:2t', '5:2t']) assert.ok(nodes.has(id), id);
    for (const id of ['3:1', '3:2', '3:3', '4:2', '4:3', '5:3', '1:777', '5:1']) assert.ok(!nodes.has(id), id);
  });

  it('lists ignored content in the appendix', () => {
    const outside = report.exclusions.filter((e) => e.reason === 'outside-board').map((e) => e.nodeId).sort();
    assert.deepEqual(outside, ['3:1', '3:2', '3:3', '4:1', '5:3']);
    assert.equal(report.exclusionSummary['outside-board'].count, 5);
  });

  it('treats boards as artboards (device-corner radius not counted)', () => {
    assert.ok(!report.issues.some((i) => i.nodeId === '2:1' && i.category === 'radius'));
  });
});
