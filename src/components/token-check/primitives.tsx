import { ArrowUpRight } from 'lucide-react';
import type { AriaRole, ReactElement, ReactNode, Ref } from 'react';
import { Badge, type BadgeTone } from '@/components/arc/badge/badge';
import { HoverCard } from '@/components/arc/hover-card/hover-card';
import { Tooltip } from '@/components/arc/tooltip/tooltip';
import { cn } from '@/lib/cn';
import { tokenDisplay } from '@/lib/token-check/check-labels';
import type { BindingState, CoverageStat, FindingSeverity } from '@/lib/token-check/types';
import { formatRate, severityLabels, stateLabels } from './labels';

/**
 * 一级区块：Header（标题 + 一句说明 + 右侧操作）/ Body / 可选 Footer。
 * 现在只用于加载状态和输入表单；报告区块用 Section + .tc-box。
 */
export function Panel({
  id,
  title,
  description,
  actions,
  footer,
  children,
  flush = false,
  headingRef,
  className,
  role,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  /** Body 不留内边距：表格、行列表自己处理左右 20px */
  flush?: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  className?: string;
  role?: AriaRole;
}) {
  const headingId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={headingId} role={role} className={cn('tc-panel', className)}>
      <div className="tc-panel-head">
        <div className="min-w-0">
          <h2 id={headingId} ref={headingRef} tabIndex={-1} className="tc-heading">
            {title}
          </h2>
          {description ? <p className="tc-panel-desc">{description}</p> : null}
        </div>
        {actions ? <div className="tc-panel-actions">{actions}</div> : null}
      </div>
      {children !== undefined && children !== null ? (
        <div className={flush ? undefined : 'tc-panel-body'}>{children}</div>
      ) : null}
      {footer ? <div className="tc-panel-foot">{footer}</div> : null}
    </section>
  );
}

/**
 * 报告区块：标题和说明直接落在页面上，只有表格、清单这类数据装进 .tc-box。
 * 结论和附录不套框，靠段距（区块间 64px、区块内 24px）分组。
 */
export function Section({
  id,
  title,
  count,
  description,
  actions,
  children,
  appendix = false,
  headingRef,
}: {
  id: string;
  title: ReactNode;
  count?: number;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  /** 附录：标题更小、正文更轻 */
  appendix?: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const headingId = `${id}-title`;
  return (
    <section id={id} aria-labelledby={headingId} className={cn('tc-section', appendix && 'tc-section--appendix')}>
      <div className="tc-section-head">
        <div className="min-w-0">
          <h2 id={headingId} ref={headingRef} tabIndex={-1} className="tc-heading">
            {title}
            {count !== undefined ? <Count n={count} /> : null}
          </h2>
          {description ? <p className="tc-section-desc">{description}</p> : null}
        </div>
        {actions ? <div className="tc-panel-actions">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** 面板标题后的数量：安静的数字，不做胶囊 */
export function Count({ n }: { n: number }) {
  return <span className="tc-count">{n}</span>;
}

export const barStates: BindingState[] = ['hyperos', 'legacy', 'other', 'unbound'];

/**
 * 四档堆叠比例条，全页唯一的彩色区域。颜色只是辅助，旁边始终有数字，读屏读 aria-label。
 * 传 onSelect 时，未覆盖的几段可以点，用来筛选待绑定列表；键盘和读屏走旁边的数量按钮，这里不进 Tab 序列。
 */
export function CoverageBar({
  stat,
  className,
  size = 'sm',
  onSelect,
}: {
  stat: CoverageStat;
  className?: string;
  size?: 'sm' | 'lg';
  onSelect?: (state: Exclude<BindingState, 'hyperos'>) => void;
}) {
  const { total } = stat;
  const pct = (n: number) => (total > 0 ? `${(n / total) * 100}%` : '0%');
  return (
    <div
      role="img"
      aria-label={
        total > 0
          ? `HyperOS ${stat.hyperos}，旧版 Kit 变量 ${stat.legacy}，非 HyperOS 库 ${stat.other}，未绑定 ${stat.unbound}，共 ${total}`
          : '无此类属性'
      }
      className={cn(
        'tc-bar',
        size === 'lg' ? 'tc-bar--lg' : 'tc-bar--sm',
        onSelect && 'tc-bar--interactive',
        className,
      )}
    >
      {total > 0
        ? barStates
            .filter((state) => stat[state] > 0)
            .map((state) =>
              onSelect && state !== 'hyperos' ? (
                <button
                  key={state}
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  title={`${stateLabels[state]} ${stat[state]} 处，点击筛选待绑定列表`}
                  className={cn('tc-seg', `tc-seg--${state}`)}
                  style={{ width: pct(stat[state]) }}
                  onClick={() => onSelect(state)}
                />
              ) : (
                <span key={state} className={cn('tc-seg', `tc-seg--${state}`)} style={{ width: pct(stat[state]) }} />
              ),
            )
        : null}
    </div>
  );
}

export function LegendDot({ state }: { state: BindingState }) {
  return <span aria-hidden className={cn('tc-dot', `tc-dot--${state}`)} />;
}

const stateTones: Record<BindingState, BadgeTone> = {
  hyperos: 'info',
  legacy: 'warning',
  other: 'neutral',
  unbound: 'danger',
};

export function StateBadge({ state }: { state: BindingState }) {
  return (
    <Badge tone={stateTones[state]} size="sm" dot>
      {stateLabels[state]}
    </Badge>
  );
}

const severityTones: Record<FindingSeverity, BadgeTone> = {
  error: 'danger',
  warning: 'warning',
  info: 'neutral',
};

export function SeverityBadge({ severity }: { severity: FindingSeverity }) {
  return (
    <Badge tone={severityTones[severity]} size="sm" dot>
      {severityLabels[severity]}
    </Badge>
  );
}

/** 「疑似插图」这类说明性标签 */
export function Tag({ children }: { children: string }) {
  return (
    <Badge tone="neutral" size="sm" outline>
      {children}
    </Badge>
  );
}

export function RateText({ stat, className }: { stat: CoverageStat; className?: string }) {
  return <span className={cn('tabular-nums', className)}>{stat.total > 0 ? formatRate(stat.rate) : '—'}</span>;
}

/** Figma 标志（单色，跟随文字颜色），用来标明链接指向 Figma 文件 */
export function FigmaMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 38 57" className={className} fill="currentColor">
      <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0Z" />
      <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0Z" />
      <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z" />
      <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" />
      <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" />
    </svg>
  );
}

/** 「在 Figma 中打开」：中性色图标按钮，悬停才变蓝 */
export function FigmaLink({ href, label }: { href: string; label: string }) {
  return (
    <Tooltip content="在 Figma 中打开">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`在 Figma 中打开「${label}」（新窗口）`}
        className="tc-icon-button"
      >
        <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.5} />
      </a>
    </Tooltip>
  );
}

/** 节点 id：优先 nodeId，缺失时从 figmaUrl 的 node-id 取 */
export function nodeIdOf(nodeId: string | undefined, figmaUrl?: string) {
  if (nodeId) return nodeId;
  const raw = figmaUrl?.match(/[?&]node-id=([0-9]+[-:][0-9]+)/)?.[1];
  return raw ? raw.replace('-', ':') : undefined;
}

/** 节点 id 对设计师没有意义，页面上不再展示；保留组件以免各处调用改动 */
export function NodeIdTag(_props: { id?: string }) {
  return null;
}

function shortenPath(parts: string[]) {
  return parts.length > 4 ? [parts[0], '…', ...parts.slice(-2)] : parts;
}

/** 图层父级路径；省略检查根节点和叶子本身。被缩短时悬停看完整路径 */
export function ParentPath({ path, className }: { path: string[]; className?: string }) {
  const parents = (path.length > 1 ? path.slice(1) : path).slice(0, -1);
  if (parents.length === 0) return null;
  const text = shortenPath(parents).join(' / ');
  const full = path.join(' / ');
  const node = <span className={cn('tc-path', className)}>{text}</span>;
  return text === parents.join(' / ') ? node : <Tooltip content={full}>{node}</Tooltip>;
}

/** 图层：名称 + 父级路径 */
export function LayerPath({ path }: { path: string[] }) {
  const leaf = path[path.length - 1] ?? '';
  return (
    <span className="block min-w-0">
      <span className="tc-layer-name">{leaf}</span>
      <ParentPath path={path} className="mt-0.5" />
    </span>
  );
}

const HEX_LEAD = /^\s*(#(?:[0-9a-f]{8}|[0-9a-f]{6}))\b(.*)$/i;

/** 当前值：以色值开头时附色块，色值用等宽，其余说明用正文字体 */
export function ValueText({ value }: { value: string }) {
  const match = value.match(HEX_LEAD);
  if (!match) {
    return (
      <span className="tc-value truncate">
        {value}
      </span>
    );
  }
  const [, hex, rest] = match;
  const alphaMatch = rest.match(/^\s+(\d{1,3})%/);
  const alpha = alphaMatch ? Number(alphaMatch[1]) / 100 : 1;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span aria-hidden className="tc-swatch">
        <span style={{ backgroundColor: hex.slice(0, 7), opacity: alpha }} />
      </span>
      <span className="tc-value truncate">
        <span className="tc-mono">{hex}</span>
        {rest}
      </span>
    </span>
  );
}

/** 列表里的简洁状态：色点 + 短标签，不用胶囊底，避免每行一个色块 */
export function StateMark({ state }: { state: BindingState }) {
  return (
    <span className="tc-state-mark">
      <LegendDot state={state} />
      {stateLabels[state]}
    </span>
  );
}

/**
 * 悬停详情卡（Arc Hover Card）：默认只露出关键信息，处境与候选放在这里（内容见 DetailCards.tsx）。
 * 悬停 0.5 秒或键盘聚焦打开，Esc 关闭，触屏点按切换；指针可以移进卡片选中文字。
 * 触发器在折叠行按钮里时传 clickToOpen={false}，点击只负责展开。
 * 宽屏时卡片统一出现在待绑定列表右外侧（右侧栏区域），窄屏退回到行下方、贴列表左边缘。
 */
export function DetailTip({
  content,
  children,
  clickToOpen = true,
  row,
}: {
  content: ReactNode;
  children: ReactElement;
  clickToOpen?: boolean;
  /** 整行热区的选择器（触发器的祖先），悬停这一行任意位置都会打开 */
  row?: string;
}) {
  return (
    <HoverCard
      side="bottom"
      align="start"
      alignTo="#tc-issues"
      hoverArea={row}
      className="tc-detail"
      clickToOpen={clickToOpen}
      content={content}
    >
      {children}
    </HoverCard>
  );
}

const TOKEN_NAME = /(miuix_[A-Za-z0-9_]+)/;

/** 去掉目录前缀后，把文本里的 Token 名（miuix_*）换成等宽字体；其余文字保持原样 */
export function TokenText({ text }: { text: string }) {
  return (
    <>
      {tokenDisplay(text)
        .split(TOKEN_NAME)
        .map((part, i) =>
          i % 2 === 1 ? (
            <code key={i} className="tc-token">
              {part}
            </code>
          ) : (
            part
          ),
        )}
    </>
  );
}
