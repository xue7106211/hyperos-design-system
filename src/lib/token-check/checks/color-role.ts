/**
 * 颜色用途检查：不按颜色值借用别的语义 Token。
 * 1. 属性和 Token 用途对不上：文字用了 fill / bg Token，描边用了 fill / text Token，面状图层的填充用了 stroke Token。
 *    例外：线状图层（最短边不超过 2px）用 stroke Token 做填充是常见的分割线画法。
 *    填充用 text Token 不算错：HyperOS 把图标和图形元素视为字体图标，可以用 text Token。
 * 2. Bg 和 Fill 混用：Bg 是承载层（弹窗、浮窗、抽屉、菜单、页面），Fill 是被绘制出来的实体表面或功能填充（按钮、开关、多选、信息提示）。
 *    靠图层名和祖先名判断，置信度低于 1。
 * 3. 借用其他组件的 Component Token：图层和祖先的名字里都看不出是这个组件。
 */
import type { NodeIndex } from '../node-index';
import { colorRoleLabels, colorRolesOf, tokenShortName, type ColorRole } from '../token-roles';
import type { BindableProperty, Finding, PropertyCategory } from '../types';
import type { AccuracyCheck } from './index';
import { boundVariable, findingFor, isPageLevel } from './shared';

const ID = 'color-role';

const EXPECTED: Partial<Record<PropertyCategory, ColorRole[]>> = {
  'text-color': ['text'],
  stroke: ['stroke'],
  fill: ['fill', 'bg', 'mask', 'stroke', 'text'],
};

const CONTAINER_WORDS = /弹窗|对话框|dialog|浮窗|popup|抽屉|drawer|sheet|菜单|menu|面板|panel|卡片|card|页面|page|背景|background|\bbg\b/i;
const CONTROL_WORDS = /按钮|button|\bbtn\b|开关|switch|多选|复选|checkbox|单选|radio|提示条|信息提示|notice|toast|标签|\btag\b|chip|badge|输入|input|滑块|slider|seekbar/i;

/** Component Token 分组 → 图层名里能认出这个组件的词 */
const COMPONENT_WORDS: Record<string, RegExp> = {
  action_bar: /action.?bar|标题栏|操作栏|顶栏/i,
  actionsheet: /action.?sheet|操作菜单|动作面板/i,
  badge: /badge|角标|新事件|红点/i,
  bottom_sheet: /bottom.?sheet|sheet|抽屉|底部面板/i,
  button: /button|\bbtn\b|按钮/i,
  checkbox: /checkbox|复选|多选/i,
  date_picker: /date|time|picker|日期|时间|选择器/i,
  dialog: /dialog|弹窗|对话框/i,
  fab: /\bfab\b|floating.?action|悬浮按钮|行动操作/i,
  floating_window: /floating|浮窗/i,
  index: /index|索引/i,
  input: /input|text.?field|输入/i,
  loading: /loading|加载|进度/i,
  menu: /menu|菜单/i,
  navigation_bar: /navigation|nav.?bar|tab.?bar|导航/i,
  notice: /notice|提示|通知/i,
  page_indicator: /indicator|指示/i,
  popupwindow: /popup|气泡|浮层/i,
  preference: /preference|list|列表|设置项|偏好/i,
  search_bar: /search|搜索/i,
  seekbar: /seek|slider|滑块|进度/i,
  segmented: /segment|分段/i,
  sidebar: /side.?bar|side.?nav|侧边/i,
  switch: /switch|开关/i,
  tabs: /tab|标签栏|页签/i,
  tool_bar: /tool.?bar|工具栏/i,
};

function names(prop: BindableProperty, nodes: NodeIndex): string {
  return [prop.nodeName, ...nodes.parents(prop.nodeId).map((info) => info.name)].join(' / ');
}

function isLineLike(prop: BindableProperty, nodes: NodeIndex): boolean {
  const box = nodes.box(prop.nodeId);
  return !!box && Math.min(box.width, box.height) <= 2;
}

function list(roles: Set<ColorRole>) {
  return [...roles].map((role) => colorRoleLabels[role]).join('、');
}

export const colorRoleCheck: AccuracyCheck = {
  id: ID,
  run(props, ctx) {
    const findings: Finding[] = [];
    for (const prop of props) {
      const expected = EXPECTED[prop.category];
      const name = boundVariable(prop);
      if (!expected || !name) continue;
      const variable = ctx.library.variableByName.get(name);
      // Reference 色板没有用途，交给 reference-tier
      if (!variable || variable.tier === 'reference') continue;
      const roles = colorRolesOf(name);
      if (!roles.size) continue;
      const short = tokenShortName(name);

      // 1. 用途对不上
      if (prop.category === 'text-color' && !roles.has('text')) {
        findings.push(findingFor(prop, ID, 'warning', `文字颜色用了${list(roles)} Token。值一样也不要借用，文字请用 text 分组的 Token。`, { current: name }));
        continue;
      }
      if (prop.category === 'stroke' && !roles.has('stroke')) {
        findings.push(
          findingFor(prop, ID, 'warning', `描边用了${list(roles)} Token。分割线和边框在深色下有专门的取值，请用 stroke 分组的 Token。`, { current: name }),
        );
        continue;
      }
      if (prop.category === 'fill') {
        // 填充用 text Token 不报：HyperOS 把图标和图形元素视为字体图标，可以用 text Token 上色
        if (roles.has('stroke') && !roles.has('fill') && !roles.has('bg') && !isLineLike(prop, ctx.nodes)) {
          findings.push(
            findingFor(prop, ID, 'warning', '面状图层的填充用了描边（stroke）Token。只有分割线这类线状图层可以这样用。', { current: name }),
          );
          continue;
        }

        // 2. Bg vs Fill
        const nodeName = prop.nodeName;
        if (roles.has('bg') && !roles.has('fill') && CONTROL_WORDS.test(nodeName)) {
          findings.push(
            findingFor(
              prop,
              ID,
              'warning',
              'bg Token 用于承载层（弹窗、浮窗、抽屉、菜单、页面）。按钮、开关、多选、信息提示这类实体表面请用 fill Token。',
              { current: name, confidence: 0.7 },
            ),
          );
          continue;
        }
        if (roles.has('fill') && !roles.has('bg') && !variable.name.startsWith('fill/list') &&
          (CONTAINER_WORDS.test(nodeName) || isPageLevel(prop.nodeId, ctx.nodes))) {
          findings.push(
            findingFor(
              prop,
              ID,
              'warning',
              'fill Token 用于按钮、开关等实体表面。弹窗、浮窗、抽屉、菜单、页面这类承载层的背景请用 bg Token。',
              { current: name, confidence: 0.7 },
            ),
          );
          continue;
        }
      }

      // 3. 借用其他组件的 Token
      if (variable.tier === 'component') {
        const group = variable.name.split('/')[0];
        const words = COMPONENT_WORDS[group];
        if (words && !words.test(names(prop, ctx.nodes))) {
          findings.push(
            findingFor(
              prop,
              ID,
              'info',
              `用了「${group}」组件的 Component Token，但图层不像是这个组件。不要因为值一样就借用其他组件的 Token，请改用通用的 Semantic Token。`,
              { current: name, confidence: 0.6 },
            ),
          );
        }
      }
    }
    return findings;
  },
};
