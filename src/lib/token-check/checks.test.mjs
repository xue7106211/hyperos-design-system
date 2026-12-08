import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import './__fixtures__/setup.mjs';

const { runTokenCheck } = await import('./engine.ts');
const { spacingRoleCheck } = await import('./checks/spacing-role.ts');
const { colorRoleCheck } = await import('./checks/color-role.ts');
const { referenceTierCheck } = await import('./checks/reference-tier.ts');
const { colorOverrideCheck } = await import('./checks/color-override.ts');
const { darkModeCheck } = await import('./checks/dark-mode.ts');
const { radiusFitCheck } = await import('./checks/radius-fit.ts');
const { typeScaleCheck } = await import('./checks/type-scale.ts');
const { colorRolesOf, spacingRoleOf } = await import('./token-roles.ts');
const { groupFindings } = await import('./finding-groups.ts');

/* ---------- 迷你 Token 库：名字取自真实的 HyperOS Design Token ---------- */

const TIER = { reference: 'Reference Token', semantic: 'Semantic Token', component: 'Component Token' };
const variables = [];
function v(key, name, tier, light, dark = light) {
  variables.push({
    key,
    id: `VariableID:9:${variables.length}`,
    name,
    collection: TIER[tier],
    tier,
    type: typeof light === 'number' ? 'FLOAT' : 'COLOR',
    scopes: ['ALL_SCOPES'],
    description: '',
    hiddenFromPublishing: false,
    aliasOf: { Light: null, Dark: null },
    resolved: { Light: light, Dark: dark },
  });
  return key;
}

const T = {
  gapH: v('gapH', 'gap/horizontal/miuix_sys_space_gap_horizontal_sm', 'semantic', 8),
  gapV: v('gapV', 'gap/vertical/miuix_sys_space_gap_vertical_sm', 'semantic', 8),
  padHCtl: v('padHCtl', 'padding/horizontal/control/miuix_sys_space_control_padding_horizontal_lg', 'semantic', 12),
  padVCtl: v('padVCtl', 'padding/vertical/control/miuix_sys_space_control_padding_vertical_lg', 'semantic', 8),
  padHBox: v('padHBox', 'padding/horizontal/container/miuix_sys_space_container_padding_horizontal_xl', 'semantic', 24),
  margin: v('margin', 'margin/miuix_sys_space_margin_md', 'semantic', 20),
  safe: v('safe', 'safe_area/bottom/miuix_sys_space_safe_area_bottom_sm', 'semantic', 24),
  space8: v('space8', 'number/space/miuix_ref_space_8', 'reference', 8),
  space12: v('space12', 'number/space/miuix_ref_space_12', 'reference', 12),
  text: v('text', 'text/default/miuix_sys_color_text_primary_enabled', 'semantic', '#000000E6', '#FFFFFFE6'),
  textDisabled: v('textDisabled', 'text/default/miuix_sys_color_text_primary_disabled', 'semantic', '#0000004D', '#FFFFFF4D'),
  fill: v('fill', 'fill/default/miuix_sys_color_fill_primary_enabled', 'semantic', '#3482FF', '#277AF7'),
  bgPage: v('bgPage', 'bg/layout/miuix_sys_color_bg_layout_white_page', 'semantic', '#FFFFFF', '#000000'),
  bgFloat: v('bgFloat', 'bg/floating/miuix_sys_color_bg_floating_white_page', 'semantic', '#FFFFFF', '#242424'),
  divider: v('divider', 'stroke/divider/miuix_sys_color_stroke_divider', 'semantic', '#0000001A', '#FFFFFF1A'),
  btnFill: v('btnFill', 'button/miuix_comp_button_color_fill_primary_enabled', 'component', '#3482FF', '#277AF7'),
  white: v('white', 'solid/white/basic/miuix_ref_white_solid_basic_level_1000', 'reference', '#FFFFFF'),
  black: v('black', 'solid/black/basic/miuix_ref_black_solid_basic_level_1000', 'reference', '#000000'),
  blue: v('blue', 'solid/blue/miuix_ref_blue_solid_level_500', 'reference', '#3482FF', '#277AF7'),
  fillList: v('fillList', 'fill/list/miuix_sys_color_fill_list_enabled', 'semantic', '#F2F2F2', '#242424'),
  rContainer: v('rContainer', 'radius/miuix_sys_radius_container', 'semantic', 20),
  rOverlay: v('rOverlay', 'radius/miuix_sys_radius_overlay_smooth_dynamic', 'semantic', 36),
  rControl: v('rControl', 'radius/miuix_sys_radius_control_sm_smooth', 'semantic', 12),
  fs14: v('fs14', 'number/font_size/miuix_ref_font_size_14', 'reference', 14),
};

const snapshot = {
  source: { fileKey: 'LIBRARYfileKey000000000', fileName: 'HyperOS Design Token', exportedAt: '2026-11-09T00:00:00.000Z' },
  collections: Object.values(TIER).map((name, i) => ({ name, tier: Object.keys(TIER)[i], modes: ['Light', 'Dark'] })),
  variables,
  styles: [
    { key: 'ts14', id: 'S:1', name: 'dp/miuix_text_style_body_small_regular_dp', styleType: 'TEXT', description: '', font: { family: 'MiSans', style: 'Regular', size: 14, lineHeight: 19 } },
  ],
};

/* ---------- 构造节点 ---------- */

const alias = (key) => ({ type: 'VARIABLE_ALIAS', id: `VariableID:${key}/1:1` });
const hex = (h) => {
  const n = Number.parseInt(h.slice(1, 7), 16);
  const a = h.length > 7 ? Number.parseInt(h.slice(7, 9), 16) / 255 : 1;
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a };
};
/** 纯色填充；传 key 时绑定变量（取该变量的 Light 值作为画面颜色） */
const solid = (colorOrKey, extra = {}) => {
  const variable = variables.find((x) => x.key === colorOrKey);
  const color = hex(variable ? variable.resolved.Light : colorOrKey);
  return { type: 'SOLID', color, ...(variable ? { boundVariables: { color: alias(colorOrKey) } } : {}), ...extra };
};
const box = (x, y, width, height) => ({ absoluteBoundingBox: { x, y, width, height } });

let seq = 0;
const frame = (name, props = {}, children = []) => ({ id: `5:${++seq}`, name, type: 'FRAME', children, ...props });
const text = (name, props = {}) => ({ id: `5:${++seq}`, name, type: 'TEXT', characters: name, style: { fontSize: 14, lineHeightPx: 19 }, ...props });

const FILE = 'DESIGNfileKey00000000000';
async function check(checkImpl, root) {
  const target = { url: `https://www.figma.com/design/${FILE}/x?node-id=${root.id.replace(':', '-')}`, fileKey: FILE, nodeId: root.id };
  const report = await runTokenCheck({
    targets: [target],
    nodesResponses: { [FILE]: { nodes: { [root.id]: { document: root } } } },
    kitComponentKeys: ['k'],
    snapshot,
    checks: [checkImpl],
  });
  return report.findings;
}

/** 一个 390×844 的手机屏幕，铺满页面底色 */
const screen = (children, fill = solid(T.bgPage)) => frame('Screen', { ...box(0, 0, 390, 844), fills: [fill] }, children);

/* ---------- 用途解析 ---------- */

describe('token roles', () => {
  it('reads spacing roles from the library groups', () => {
    assert.deepEqual(spacingRoleOf('gap/horizontal/miuix_sys_space_gap_horizontal_sm'), { kind: 'gap', axis: 'horizontal' });
    assert.deepEqual(spacingRoleOf('padding/vertical/control/x'), { kind: 'padding', axis: 'vertical', level: 'control' });
    assert.deepEqual(spacingRoleOf('margin/miuix_sys_space_margin_md'), { kind: 'margin' });
    assert.deepEqual(spacingRoleOf('safe_area/bottom/x'), { kind: 'safe-area' });
    assert.equal(spacingRoleOf('number/space/miuix_ref_space_8'), null);
  });

  it('reads color roles from group and name', () => {
    assert.deepEqual([...colorRolesOf('text/default/miuix_sys_color_text_primary_enabled')], ['text']);
    assert.deepEqual([...colorRolesOf('fill/neutra/miuix_sys_color_bg_neutra_enabled')].sort(), ['bg', 'fill']);
    assert.deepEqual([...colorRolesOf('button/miuix_comp_button_color_fill_primary_enabled')], ['fill']);
    assert.equal(colorRolesOf('menu/miuix_comp_menu_color_arrow_enabled').size, 0);
  });
});

/* ---------- 间距用途 ---------- */

describe('spacing-role', () => {
  const row = (props, children = [text('a'), text('b')]) => frame('Row', { layoutMode: 'HORIZONTAL', ...props }, children);

  it('accepts matching gap and padding tokens', async () => {
    const root = screen([
      row({ ...box(0, 0, 200, 40), itemSpacing: 8, paddingLeft: 12, paddingTop: 8, boundVariables: { itemSpacing: alias(T.gapH), paddingLeft: alias(T.padHCtl), paddingTop: alias(T.padVCtl) } }),
    ]);
    assert.deepEqual(await check(spacingRoleCheck, root), []);
  });

  it('flags padding tokens on itemSpacing and wrong gap axis', async () => {
    const root = screen([
      row({ ...box(0, 0, 200, 40), itemSpacing: 8, boundVariables: { itemSpacing: alias(T.padVCtl) } }),
      row({ ...box(0, 50, 200, 40), itemSpacing: 8, boundVariables: { itemSpacing: alias(T.gapV) } }),
    ]);
    const findings = await check(spacingRoleCheck, root);
    assert.equal(findings.length, 2);
    assert.match(findings[0].message, /gap Token/);
    assert.equal(findings[0].suggestion, 'gap/horizontal/miuix_sys_space_gap_horizontal_sm');
    assert.match(findings[1].message, /gap\/horizontal/);
  });

  it('flags gap on padding and wrong padding axis', async () => {
    const root = screen([
      row({ ...box(0, 0, 200, 40), paddingLeft: 8, paddingTop: 12, boundVariables: { paddingLeft: alias(T.gapH), paddingTop: alias(T.padHCtl) } }),
    ]);
    const findings = await check(spacingRoleCheck, root);
    assert.equal(findings.length, 2);
    assert.ok(findings.some((f) => f.field === 'paddingLeft' && /padding Token/.test(f.message)));
    assert.ok(findings.some((f) => f.field === 'paddingTop' && /padding\/vertical/.test(f.message)));
  });

  it('allows margin only on the left and right of page-level containers', async () => {
    const page = frame('Content', { ...box(0, 0, 390, 400), layoutMode: 'VERTICAL', paddingLeft: 20, paddingTop: 20, boundVariables: { paddingLeft: alias(T.margin), paddingTop: alias(T.margin) } }, [text('a')]);
    const card = row({ ...box(20, 500, 200, 40), paddingLeft: 20, boundVariables: { paddingLeft: alias(T.margin) } });
    const findings = await check(spacingRoleCheck, screen([page, card]));
    assert.equal(findings.length, 2);
    assert.ok(findings.some((f) => f.nodeId === page.id && f.field === 'paddingTop'));
    assert.ok(findings.some((f) => f.nodeId === card.id && /页面级容器/.test(f.message)));
  });

  it('suggests margin for container padding on page-level sides', async () => {
    const page = frame('Content', { ...box(0, 0, 390, 400), layoutMode: 'VERTICAL', paddingLeft: 24, boundVariables: { paddingLeft: alias(T.padHBox) } }, [text('a')]);
    const [finding] = await check(spacingRoleCheck, screen([page]));
    assert.equal(finding.severity, 'info');
    assert.match(finding.message, /margin/);
  });

  it('keeps safe_area for the bottom padding of bottom-docked containers', async () => {
    const docked = row({ ...box(0, 780, 390, 64), paddingBottom: 24, paddingTop: 24, boundVariables: { paddingBottom: alias(T.safe), paddingTop: alias(T.safe) } });
    const floating = row({ ...box(0, 300, 390, 64), paddingBottom: 24, boundVariables: { paddingBottom: alias(T.safe) } });
    const findings = await check(spacingRoleCheck, screen([docked, floating]));
    assert.equal(findings.length, 2);
    assert.ok(findings.some((f) => f.nodeId === docked.id && f.field === 'paddingTop' && f.severity === 'warning'));
    assert.ok(findings.some((f) => f.nodeId === floating.id && f.severity === 'info'));
  });
});

/* ---------- 颜色用途 ---------- */

describe('color-role', () => {
  it('flags text colors bound to fill tokens and strokes bound to fill tokens', async () => {
    const label = text('标题', { fills: [solid(T.fill)] });
    const card = frame('Item', { ...box(0, 0, 200, 60), fills: [solid(T.bgFloat)], strokes: [solid(T.fill)], strokeWeight: 1 });
    const findings = await check(colorRoleCheck, screen([label, card]));
    assert.ok(findings.some((f) => f.nodeId === label.id && /text 分组/.test(f.message)));
    assert.ok(findings.some((f) => f.nodeId === card.id && f.field === 'strokes[0]' && /stroke 分组/.test(f.message)));
  });

  it('allows text tokens on fills (icons count as font icons)', async () => {
    const icon = frame('Glyph', { ...box(0, 0, 24, 24), fills: [solid(T.text)] });
    assert.deepEqual(await check(colorRoleCheck, screen([icon])), []);
  });

  it('allows stroke tokens as fills on line-like layers only', async () => {
    const line = frame('Divider', { ...box(0, 0, 390, 0.7), fills: [solid(T.divider)] });
    const block = frame('Block', { ...box(0, 10, 200, 60), fills: [solid(T.divider)] });
    const findings = await check(colorRoleCheck, screen([line, block]));
    assert.equal(findings.length, 1);
    assert.equal(findings[0].nodeId, block.id);
  });

  it('separates Bg (carrier layers) from Fill (drawn surfaces)', async () => {
    const button = frame('按钮', { ...box(0, 0, 120, 40), fills: [solid(T.bgFloat)] });
    const dialog = frame('弹窗', { ...box(0, 100, 300, 200), fills: [solid(T.fill)] });
    const okDialog = frame('Dialog', { ...box(0, 400, 300, 200), fills: [solid(T.bgFloat)] });
    const findings = await check(colorRoleCheck, screen([button, dialog, okDialog]));
    assert.equal(findings.length, 2);
    assert.ok(findings.some((f) => f.nodeId === button.id && /fill Token/.test(f.message)));
    assert.ok(findings.some((f) => f.nodeId === dialog.id && /bg Token/.test(f.message)));
  });

  it('flags component tokens borrowed by unrelated layers', async () => {
    const tag = frame('Tag', { ...box(0, 0, 60, 24), fills: [solid(T.btnFill)] });
    const button = frame('Primary Button', { ...box(0, 40, 120, 40) }, [frame('Surface', { ...box(0, 40, 120, 40), fills: [solid(T.btnFill)] })]);
    const findings = await check(colorRoleCheck, screen([tag, button]));
    assert.equal(findings.length, 1);
    assert.equal(findings[0].nodeId, tag.id);
    assert.equal(findings[0].severity, 'info');
  });
});

/* ---------- Reference 颜色 ---------- */

describe('reference-tier', () => {
  it('allows mode-invariant reference colors when the backdrop does not change', async () => {
    const chip = frame('Chip', { ...box(10, 10, 60, 24), fills: [solid(T.white)] });
    const root = screen([chip], solid('#F5F5F5'));
    assert.deepEqual(await check(referenceTierCheck, root), []);
  });

  it('flags invariant reference colors on a backdrop that flips in dark mode', async () => {
    const label = text('正文', { ...box(10, 10, 60, 20), fills: [solid(T.black)] });
    const [finding] = await check(referenceTierCheck, screen([label]));
    assert.equal(finding.severity, 'info');
    assert.match(finding.message, /深色下会变/);
  });

  it('still warns on reference colors that differ between modes and on reference numbers', async () => {
    const chip = frame('Chip', { ...box(10, 10, 60, 24), fills: [solid(T.blue)], layoutMode: 'HORIZONTAL', paddingLeft: 8, boundVariables: { paddingLeft: alias(T.space8) } }, [text('a')]);
    const findings = await check(referenceTierCheck, screen([chip]));
    assert.equal(findings.length, 2);
    assert.ok(findings.every((f) => f.severity === 'warning'));
  });
});

/* ---------- 透明度和混合模式 ---------- */

describe('color-override', () => {
  it('does not flag paint opacity that only carries the token alpha', async () => {
    // Figma 绑定半透明变量时把透明度写进 paint.opacity：Token 30%，paint.color.a = 1，opacity = 0.3
    const label = text('禁用', { ...box(0, 0, 60, 20), fills: [{ ...solid(T.textDisabled), color: { r: 0, g: 0, b: 0, a: 1 }, opacity: 0.3 }] });
    const faded = text('再淡一点', { ...box(0, 30, 60, 20), fills: [{ ...solid(T.textDisabled), color: { r: 0, g: 0, b: 0, a: 1 }, opacity: 0.15 }] });
    const findings = await check(colorOverrideCheck, screen([label, faded]));
    assert.equal(findings.length, 1);
    assert.equal(findings[0].nodeId, faded.id);
    assert.match(findings[0].message, /额外乘了 50%/);
  });

  it('flags layer opacity, paint opacity and blend modes on bound colors', async () => {
    const faded = frame('Faded', { ...box(0, 0, 100, 40), opacity: 0.5, fills: [solid(T.fill)], strokes: [solid(T.divider)], strokeWeight: 1 });
    const tinted = frame('Tinted', { ...box(0, 50, 100, 40), fills: [solid(T.fill, { opacity: 0.3, blendMode: 'MULTIPLY' })] });
    const blended = frame('Blended', { ...box(0, 100, 100, 40), blendMode: 'OVERLAY', fills: [solid(T.fill)] });
    const plain = frame('Plain', { ...box(0, 150, 100, 40), opacity: 0.5, fills: [solid('#3482FF')] });
    const findings = await check(colorOverrideCheck, screen([faded, tinted, blended, plain]));
    // 同一图层的图层不透明度只报一次
    assert.equal(findings.filter((f) => f.nodeId === faded.id).length, 1);
    assert.equal(findings.filter((f) => f.nodeId === tinted.id).length, 2);
    assert.ok(findings.some((f) => f.nodeId === blended.id && f.field === 'blendMode'));
    assert.ok(!findings.some((f) => f.nodeId === plain.id));
  });
});

/* ---------- 深色模拟 ---------- */

describe('dark-mode', () => {
  it('flags hard-coded dark text on a page that turns black', async () => {
    const label = text('标题', { ...box(10, 10, 100, 20), fills: [solid('#000000')] });
    const [finding] = await check(darkModeCheck, screen([label]));
    assert.equal(finding.severity, 'error');
    assert.equal(finding.field, 'dark-contrast');
  });

  it('flags bound light text on a hard-coded white card', async () => {
    const label = text('标题', { ...box(20, 20, 100, 20), fills: [solid(T.text)] });
    const card = frame('Card', { ...box(10, 10, 300, 100), fills: [solid('#FFFFFF')] }, [label]);
    const findings = await check(darkModeCheck, screen([card]));
    assert.ok(findings.some((f) => f.nodeId === label.id && f.severity === 'error'));
    assert.ok(findings.some((f) => f.nodeId === card.id && f.field === 'dark-surface' && f.severity === 'warning'));
  });

  it('groups dark-mode findings with different colors into one issue', async () => {
    const a = text('标题', { ...box(10, 10, 100, 20), fills: [solid('#000000')] });
    const b = text('副标题', { ...box(10, 40, 100, 20), fills: [solid('#111111')] });
    const findings = await check(darkModeCheck, screen([a, b]));
    assert.equal(findings.length, 2);
    assert.ok(findings.every((f) => f.current === undefined && /#[0-9A-F]{6}/.test(f.message)));
    const [section] = groupFindings(findings);
    assert.equal(section.groups.length, 1);
  });

  it('accepts text and surfaces that follow the theme', async () => {
    const label = text('标题', { ...box(20, 20, 100, 20), fills: [solid(T.text)] });
    const card = frame('Card', { ...box(10, 10, 300, 100), fills: [solid(T.bgFloat)] }, [label]);
    assert.deepEqual(await check(darkModeCheck, screen([card])), []);
  });

  it('notes surfaces that merge into the background in dark mode', async () => {
    // 亮色 #F2F2F2 叠在白色浮层上能区分；深色下两者都是 #242424
    const card = frame('Card', { ...box(10, 10, 300, 100), fills: [solid(T.fillList)] });
    const page = screen([frame('Panel', { ...box(0, 0, 390, 400), fills: [solid(T.bgFloat)] }, [card])]);
    const findings = await check(darkModeCheck, page);
    assert.ok(findings.some((f) => f.nodeId === card.id && f.severity === 'info'));
  });

  it('does not judge layers placed directly on the canvas', async () => {
    const label = text('标题', { ...box(10, 10, 100, 20), fills: [solid('#000000')] });
    const root = frame('Loose', { ...box(0, 0, 390, 844) }, [label]);
    assert.deepEqual(await check(darkModeCheck, root), []);
  });
});

/* ---------- 圆角 ---------- */

describe('radius-fit', () => {
  it('flags inner radius larger than its container', async () => {
    const inner = frame('Inner', { ...box(10, 10, 280, 80), cornerRadius: 20, boundVariables: { topLeftRadius: alias(T.rContainer) } });
    const outer = frame('Outer', { ...box(0, 0, 300, 100), cornerRadius: 12, boundVariables: { topLeftRadius: alias(T.rControl) } }, [inner]);
    const findings = await check(radiusFitCheck, screen([outer]));
    assert.equal(findings.length, 1);
    assert.equal(findings[0].field, 'nested-radius');
  });

  it('notes overlay radius on small elements and pill shapes without radius_full', async () => {
    const chip = frame('Chip', { ...box(0, 0, 80, 32), cornerRadius: 36, boundVariables: { topLeftRadius: alias(T.rOverlay) } });
    const findings = await check(radiusFitCheck, screen([chip]));
    assert.ok(findings.some((f) => /浮层/.test(f.message)));
    assert.ok(findings.some((f) => /radius_full/.test(f.message)));
  });
});

/* ---------- 字号与行高 ---------- */

describe('type-scale', () => {
  it('flags line heights off the HyperOS text-style scale', async () => {
    const good = text('a', { boundVariables: { fontSize: alias(T.fs14) } });
    const bad = text('b', { style: { fontSize: 14, lineHeightPx: 24 }, boundVariables: { fontSize: alias(T.fs14) } });
    const findings = await check(typeScaleCheck, screen([good, bad]));
    assert.equal(findings.length, 1);
    assert.equal(findings[0].nodeId, bad.id);
    assert.equal(findings[0].suggestion, '14/19');
  });
});

describe('reference-tier category fit', () => {
  it('flags a space value bound to a radius and suggests radius tokens only', async () => {
    const chip = frame('Chip', { ...box(0, 0, 80, 40), cornerRadius: 12, boundVariables: { topLeftRadius: alias(T.space12) } });
    const [finding] = await check(referenceTierCheck, screen([chip]));
    assert.match(finding.message, /圆角绑定了 number\/space/);
    assert.equal(finding.suggestion, 'radius/miuix_sys_radius_control_sm_smooth');
  });
});
