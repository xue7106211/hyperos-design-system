/** 准确性检查和发现字段的中文名；报告页与 Markdown 导出共用 */

export const CHECK_LABELS: Record<string, string> = {
  'dark-mode': '深色模拟',
  'color-role': '颜色用途',
  'color-override': '透明度与混合模式',
  'reference-tier': 'Reference 层直用',
  'spacing-role': '间距用途',
  'radius-fit': '圆角匹配',
  'type-scale': '字号行高档位',
};

export function checkLabelOf(id: string): string {
  return CHECK_LABELS[id] ?? id;
}

/** 检查器自己生成的字段（不是 Figma 属性名） */
const FINDING_FIELD_LABELS: Record<string, string> = {
  'dark-contrast': '深色下的文字对比度',
  'dark-surface': '深色下的表面',
  opacity: '图层不透明度',
  blendMode: '图层混合模式',
  'nested-radius': '嵌套圆角',
  'overlay-radius': '浮层圆角',
  'pill-radius': '胶囊圆角',
};

export function findingFieldLabel(field: string): string {
  if (FINDING_FIELD_LABELS[field]) return FINDING_FIELD_LABELS[field];
  const paint = field.match(/^(fills|strokes)\[(\d+)\]\.(opacity|blendMode)$/);
  if (paint) return `${paint[1]}[${paint[2]}] ${paint[3] === 'opacity' ? '填充不透明度' : '填充混合模式'}`;
  return field;
}

/**
 * 展示 Token 时只保留名称本身，去掉库里的分组路径：
 * `padding/horizontal/container/miuix_sys_space_…` → `miuix_sys_space_…`。
 * 文本里可能夹着多个 Token（「a、b」「name × 30%」），逐个替换，其余文字不动。
 */
export function tokenDisplay(text: string): string {
  return text.replace(/(?:[\w-]+\/)+([\w-]+)/g, (match, name: string) => (name.includes('_') ? name : match));
}

/** 分组标题：一句话说清问题，完整说明放进展开区域。按说明文字匹配，旧报告也适用 */
const FINDING_TITLES: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/^深色下文字几乎看不见/, '深色下文字看不见'],
  [/^深色下文字对比度不够/, '深色下文字对比度不足'],
  [/^深色下这块表面仍是浅色/, '深色下表面仍是浅色'],
  [/深色下几乎同色/, '深色下表面和背景融在一起'],
  [/^文字颜色用了/, '文字颜色没用 text Token'],
  [/^描边用了/, '描边没用 stroke Token'],
  [/^面状图层的填充用了描边/, '面状填充用了 stroke Token'],
  [/^bg Token 用于承载层/, '实体表面用了 bg Token'],
  [/^fill Token 用于按钮/, '承载层背景用了 fill Token'],
  [/组件的 Component Token，但图层不像/, '借用了其他组件的 Token'],
  [/填充不透明度又额外乘了/, '填充额外调了不透明度'],
  [/^这一层颜色绑了 Token，又设置了混合模式/, '填充设置了混合模式'],
  [/^图层不透明度是/, '图层调了不透明度'],
  [/^图层设置了混合模式/, '图层设置了混合模式'],
  [/^(圆角|间距)绑定了 number\/\w+ 分组的数值/, (m) => `${m[1]}用了其他分组的 Reference 数值`],
  [/深浅色相同的 Reference 颜色，但它背后/, '固定色放在会变色的背景上'],
  [/深浅色取值不同的 Reference 颜色/, '直接用了 Reference 颜色'],
  [/Reference 层数值/, '直接用了 Reference 数值'],
  [/^子元素之间的间距应使用 gap/, '元素间距没用 gap Token'],
  [/排列的间距应使用 gap\/(\w+)/, (m) => `间距方向不对，应为 gap/${m[1]}`],
  [/^内边距应使用 padding Token/, '内边距用了 gap Token'],
  [/^safe_area\/bottom 是底部安全区/, 'safe_area 用在了非底部'],
  [/没有贴着屏幕底边/, '非贴底容器用了 safe_area'],
  [/^margin 是页面左右两侧的边距/, '上下内边距用了 margin'],
  [/^margin 只用于页面级容器/, '组件内部用了 margin'],
  [/是(\S+)内边距，应使用 padding\/(\w+)/, (m) => `内边距方向不对，应为 padding/${m[2]}`],
  [/^这是页面级容器/, '页面左右边距应使用 margin'],
  [/^内层圆角/, '内层圆角大于外层'],
  [/是浮层（弹窗、抽屉、浮窗）的圆角/, '小元素用了浮层圆角'],
  [/画面上已经是胶囊形/, '胶囊形没用 radius_full'],
  [/号字配了 .* 的行高/, '字号和行高档位不一致'],
];

export function findingTitle(message: string): string {
  for (const [pattern, title] of FINDING_TITLES) {
    const match = message.match(pattern);
    if (match) return typeof title === 'string' ? title : title(match);
  }
  // 兜底：取第一句
  return message.split(/[。：]/)[0];
}
