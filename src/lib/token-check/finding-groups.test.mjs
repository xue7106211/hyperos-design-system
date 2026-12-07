import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import './__fixtures__/setup.mjs';

const { groupFindings } = await import('./finding-groups.ts');

const f = (checkId, nodeId, extra = {}) => ({
  checkId,
  severity: 'warning',
  nodeId,
  nodeName: nodeId,
  path: ['root', nodeId],
  field: 'cornerRadius',
  message: 'm',
  confidence: 1,
  figmaUrl: 'u',
  ...extra,
});

describe('groupFindings', () => {
  it('groups by check, then by same problem / token / suggestion', () => {
    const sections = groupFindings([
      f('reference-tier', 'a', { current: 'space_10', suggestion: 's' }),
      f('reference-tier', 'b', { current: 'space_10', suggestion: 's' }),
      f('reference-tier', 'c', { current: 'space_8' }),
      f('dark-mode', 'd', { severity: 'error', field: 'dark-contrast', message: 'x1' }),
      f('dark-mode', 'e', { severity: 'error', field: 'dark-contrast', message: 'x2' }),
    ]);
    // error 所在的检查排在前面
    assert.deepEqual(sections.map((s) => s.checkId), ['dark-mode', 'reference-tier']);
    assert.equal(sections[0].groups.length, 1);
    assert.equal(sections[0].groups[0].findings.length, 2);
    assert.equal(sections[1].total, 3);
    assert.deepEqual(sections[1].groups.map((g) => g.findings.length), [2, 1]);
  });

  it('merges the same UI repeated across component instances', () => {
    const cell = (id) => f('reference-tier', id, { nodeName: '选中', path: ['手机端', '内容', '周', '日', '选中'], current: 'space_10' });
    const [section] = groupFindings([
      cell('I1:1;9:1'),
      cell('I1:2;9:2'),
      cell('I1:3;9:1'),
      f('reference-tier', 'x', { nodeName: '选中', path: ['手机端', '标题', '选中'], current: 'space_10' }),
    ]);
    assert.equal(section.total, 4);
    assert.equal(section.uiTotal, 2);
    const [group] = section.groups;
    assert.deepEqual(group.ui.map((ui) => ui.findings.length), [3, 1]);
    assert.equal(group.ui[0].representative.nodeId, 'I1:1;9:1');
  });

  it('keeps the same path in different targets apart', () => {
    const [section] = groupFindings([f('reference-tier', 'a', { targetIndex: 0 }), f('reference-tier', 'b', { targetIndex: 1, path: ['root', 'a'] })]);
    assert.equal(section.uiTotal, 2);
  });

  it('treats fills[0] and fills[1] as the same field', () => {
    const [section] = groupFindings([f('color-role', 'a', { field: 'fills[0]' }), f('color-role', 'b', { field: 'fills[1]' })]);
    assert.equal(section.groups.length, 1);
    assert.equal(section.groups[0].field, 'fills');
  });
});

describe('tokenDisplay', async () => {
  const { tokenDisplay } = await import('./check-labels.ts');
  it('strips group paths and keeps surrounding text', () => {
    assert.equal(tokenDisplay('padding/horizontal/container/miuix_sys_space_container_padding_horizontal_lg'), 'miuix_sys_space_container_padding_horizontal_lg');
    assert.equal(tokenDisplay('text/default/miuix_sys_color_text_primary_disabled × 30%'), 'miuix_sys_color_text_primary_disabled × 30%');
    assert.equal(tokenDisplay('gap/horizontal/a_b、radius/miuix_sys_radius_full_smooth'), 'a_b、miuix_sys_radius_full_smooth');
    assert.equal(tokenDisplay('深色：文字 #000000 / 背景 #FFFFFF'), '深色：文字 #000000 / 背景 #FFFFFF');
  });
});

describe('findingTitle', async () => {
  const { findingTitle } = await import('./check-labels.ts');
  it('shortens group titles', () => {
    assert.equal(findingTitle('圆角绑定了 number/space 分组的数值，用途不对。请改用 radius 分组的 Semantic Token。'), '圆角用了其他分组的 Reference 数值');
    assert.equal(findingTitle('paddingTop 是纵向内边距，应使用 padding/vertical，这里用了 padding/horizontal。'), '内边距方向不对，应为 padding/vertical');
    assert.equal(findingTitle('深色下文字几乎看不见：亮色 15.3:1，深色 1.1:1'), '深色下文字看不见');
    assert.equal(findingTitle('未知规则。后面的说明'), '未知规则');
  });
});
