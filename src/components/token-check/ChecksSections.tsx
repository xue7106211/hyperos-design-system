'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Accordion } from '@/components/arc/accordion/accordion';
import { EmptyState } from '@/components/arc/empty-state/empty-state';
import { findingTitle } from '@/lib/token-check/check-labels';
import { FindingPreview } from './FindingPreview';
import { groupFindings, uiCount, type CheckSection, type FindingGroup, type SameUi } from '@/lib/token-check/finding-groups';
import { waiverKey } from '@/lib/token-check/review-state';
import type { BindableProperty, Exclusion, Finding, TokenCheckReport } from '@/lib/token-check/types';
import {
  categoryLabels,
  checkLabel,
  exclusionHints,
  exclusionLabels,
  exclusionOrder,
  findingFieldLabel,
  formatDateTime,
  stateLabels,
  uncertainLabels,
} from './labels';
import {
  FigmaLink,
  LayerPath,
  NodeIdTag,
  nodeIdOf,
  Section,
  SeverityBadge,
  TokenText,
} from './primitives';

const PAGE_SIZE = 20;

export function AccuracySection({ report }: { report: TokenCheckReport }) {
  const { findings } = report;
  const sections = useMemo(() => groupFindings(findings), [findings]);
  const total = uiCount(sections);
  return (
    <Section
      id="tc-accuracy"
      title="准确性评估"
      count={total}
      description={
        total < findings.length
          ? `确认已绑定的 Token 用得对不对。同类 UI 已合并，共 ${findings.length} 个图层`
          : '确认已绑定的 Token 用得对不对'
      }
    >
      {findings.length === 0 ? (
        <div className="tc-box">
          <EmptyState title="没有发现问题" description="已绑定的 Token 用途正确，深色模拟下也没有明显问题" />
        </div>
      ) : (
        <div className="tc-check-sections">
          {sections.map((section) => (
            <CheckBlock key={section.checkId} section={section} />
          ))}
        </div>
      )}
    </Section>
  );
}

/** 一类检查：标题行 + 按「同一问题」归并后的折叠列表，默认全部收起 */
function CheckBlock({ section }: { section: CheckSection }) {
  const [open, setOpen] = useState(-1);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const shown = section.groups.slice(0, visible);
  const remaining = section.groups.length - shown.length;
  return (
    <div className="tc-box">
      <div className="tc-check-head">
        <h3 className="tc-check-title">{checkLabel(section.checkId)}</h3>
        <span className="tc-fix-count">
          <b>{section.uiTotal}</b> 处 · {section.groups.length} 类
        </span>
      </div>
      <Accordion
        className="tc-fixes"
        value={open}
        onValueChange={setOpen}
        items={shown.map((group, index) => ({
          id: group.key,
          title: (
            <span className="tc-finding-title">
              <span className="tc-finding-message"><TokenText text={findingTitle(group.message)} /></span>
            </span>
          ),
          meta: (
            <span className="tc-fix-meta">
              <SeverityBadge severity={group.severity} />
              <span className="tc-fix-count" title={group.findings.length > group.ui.length ? `共 ${group.findings.length} 个图层` : undefined}>
                <b>{group.ui.length}</b> 处
              </span>
            </span>
          ),
          content: <FindingGroupBody group={group} active={open === index} />,
        }))}
      />
      {remaining > 0 ? (
        <div className="tc-more">
          <button type="button" className="tc-fine-more" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            再显示 {Math.min(PAGE_SIZE, remaining)} 类（剩余 {remaining} 类）
          </button>
        </div>
      ) : null}
    </div>
  );
}

function FindingGroupBody({ group, active }: { group: FindingGroup; active: boolean }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  const shown = group.ui.slice(0, visible);
  const remaining = group.ui.length - shown.length;
  return (
    <div className="tc-fix-layers">
      <p className="tc-finding-detail"><TokenText text={group.message} /></p>
      <dl className="tc-kv tc-finding-kv">
        <dt>字段</dt>
        <dd><code className="tc-token">{findingFieldLabel(group.field)}</code></dd>
        {group.current ? (
          <>
            <dt>当前</dt>
            <dd><TokenText text={group.current} /></dd>
          </>
        ) : null}
        {group.suggestion ? (
          <>
            <dt>建议</dt>
            <dd><TokenText text={group.suggestion} /></dd>
          </>
        ) : null}
      </dl>
      {group.confidence < 1 ? <p className="tc-finding-note">按图层名和位置推断，请人工确认</p> : null}
      <ul>
        {shown.map((ui) => (
          <SameUiRow key={ui.key} ui={ui} groupMessage={group.message} active={active} />
        ))}
      </ul>
      <MoreLink remaining={remaining} onClick={() => setVisible((v) => v + PAGE_SIZE)} />
    </div>
  );
}

/** 同类 UI 只列代表的一处；其余实例默认收起，需要时展开逐个跳转 */
function SameUiRow({ ui, groupMessage, active }: { ui: SameUi; groupMessage: string; active: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const f = ui.representative;
  const others = ui.findings.length - 1;
  return (
    <li className="tc-fix-layer tc-finding-layer">
      {f.preview ? (
        <span className="tc-finding-thumb">
          <FindingPreview preview={f.preview} label={f.nodeName} active={active} />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <LayerPath path={f.path} />
        {f.message !== groupMessage ? <span className="tc-finding-note"><TokenText text={f.message} /></span> : null}
        {others > 0 ? (
          <span className="tc-finding-note">
            同类 UI 共 {ui.findings.length} 处，通常改组件或其中一处即可。{' '}
            <button type="button" className="tc-fine-link" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
              {expanded ? '收起' : `查看其余 ${others} 处`}
            </button>
          </span>
        ) : null}
        {expanded ? (
          <span className="tc-same-ui-list">
            {ui.findings.slice(1).map((other: Finding, i) => (
              <a
                key={`${other.nodeId}-${i}`}
                href={other.figmaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tc-fine-link"
                aria-label={`在 Figma 中打开第 ${i + 2} 处「${other.nodeName}」（新窗口）`}
              >
                第 {i + 2} 处
              </a>
            ))}
          </span>
        ) : null}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <NodeIdTag id={nodeIdOf(f.nodeId, f.figmaUrl)} />
        <FigmaLink href={f.figmaUrl} label={f.nodeName} />
      </span>
    </li>
  );
}

function MoreLink({ remaining, onClick }: { remaining: number; onClick: () => void }) {
  if (remaining <= 0) return null;
  return (
    <button type="button" className="tc-fine-more" onClick={onClick}>
      再显示 {Math.min(PAGE_SIZE, remaining)} 条（剩余 {remaining} 条）
    </button>
  );
}

/** 附录里的一行：图层名 + 说明 + 位置。全部用正文小字，不用标签和卡片 */
function FineRow({
  name,
  note,
  nodeId,
  href,
  action,
}: {
  name: string;
  note: ReactNode;
  nodeId?: string;
  href: string;
  action?: ReactNode;
}) {
  return (
    <li className="tc-fine-row">
      <span className="tc-fine-row-text">
        <span className="tc-fine-name">{name}</span>
        <span>{note}</span>
      </span>
      <span className="tc-fine-row-end">
        {action}
        <NodeIdTag id={nodeId} />
        <FigmaLink href={href} label={name} />
      </span>
    </li>
  );
}

function ExclusionItems({ reason, items }: { reason: Exclusion['reason']; items: Exclusion[] }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  if (items.length === 0) return <p className="tc-fine-empty">没有明细</p>;
  return (
    <>
      <ul className="tc-fine-list">
        {items.slice(0, visible).map((ex) => (
          <FineRow
            key={`${reason}-${ex.nodeId}`}
            name={ex.path[ex.path.length - 1] ?? ex.nodeName}
            note={
              <>
                {ex.detail} · <span className="tabular-nums">{ex.nodeCount}</span> 个图层
              </>
            }
            nodeId={nodeIdOf(ex.nodeId, ex.figmaUrl)}
            href={ex.figmaUrl}
          />
        ))}
      </ul>
      <MoreLink remaining={items.length - visible} onClick={() => setVisible((v) => v + PAGE_SIZE)} />
    </>
  );
}

function WaivedItems({
  waived,
  onWaive,
}: {
  waived: BindableProperty[];
  onWaive: (keys: string[], waived: boolean) => void;
}) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  return (
    <>
      <ul className="tc-fine-list">
        {waived.slice(0, visible).map((issue, i) => (
          <FineRow
            key={`${waiverKey(issue)}-${i}`}
            name={issue.nodeName}
            note={
              <>
                {categoryLabels[issue.category]} · {stateLabels[issue.state]} · {issue.value}
              </>
            }
            nodeId={nodeIdOf(issue.nodeId, issue.figmaUrl)}
            href={issue.figmaUrl}
            action={
              <button type="button" className="tc-fine-link" onClick={() => onWaive([waiverKey(issue)], false)}>
                撤销
              </button>
            }
          />
        ))}
      </ul>
      <MoreLink remaining={waived.length - visible} onClick={() => setVisible((v) => v + PAGE_SIZE)} />
    </>
  );
}

/**
 * 校对说明：像产品页底部的参考说明。小字、弱色、连续段落，只在读者想核对时才去看。
 * 明细收在小号折叠里，不再和正文区块争夺注意力。
 */
export function Appendix({
  report,
  waived,
  onWaive,
}: {
  report: TokenCheckReport;
  waived: BindableProperty[];
  onWaive: (keys: string[], waived: boolean) => void;
}) {
  const { exclusionSummary, exclusions, uncertain, checksRun } = report;
  const totalNodes = exclusionOrder.reduce((s, r) => s + exclusionSummary[r].nodeCount, 0);
  const exclusionParts = exclusionOrder
    .filter((r) => exclusionSummary[r].count > 0)
    .map((r) => `${exclusionLabels[r]} ${exclusionSummary[r].count} 处（${exclusionSummary[r].nodeCount} 个图层）`);

  return (
    <section id="tc-appendix" aria-labelledby="tc-appendix-title" className="tc-fine">
      <h2 id="tc-appendix-title" tabIndex={-1} className="tc-fine-title">
        校对说明
      </h2>

      <p>
        覆盖率 = 绑定 HyperOS Token 的属性 ÷ 可绑定属性。统计填充、文字颜色、描边、文字样式、圆角和间距 6
        类属性；阴影等效果不在 Design Token 范围内，不统计。
      </p>
      <p>
        对照 {report.library.fileName}，{formatDateTime(report.library.exportedAt)} 导出的快照。本次准确性评估运行了
        {checksRun.length > 0 ? checksRun.map(checkLabel).join('、') : '：无'}。深色模拟把绑定了 HyperOS 变量的颜色换成 Dark 值、写死的颜色保持不变后重新叠色；颜色来自图片、样式、旧版或第三方变量时不下结论。标注「请人工确认」的发现是按图层名和位置推断的。
      </p>

      <p>
        共排除 <span className="tabular-nums">{totalNodes}</span> 个图层，不计入覆盖率
        {exclusionParts.length > 0 ? `：${exclusionParts.join('、')}` : ''}。
        {exclusionOrder.map((r) => exclusionHints[r]).join('；')}。
      </p>
      {exclusions.length > 0 ? (
        <Accordion
          className="tc-fine-accordion"
          defaultOpen={-1}
          items={exclusionOrder
            .filter((r) => exclusionSummary[r].count > 0)
            .map((reason) => ({
              id: reason,
              title: `${exclusionLabels[reason]}明细`,
              meta: `${exclusionSummary[reason].count} 处`,
              content: <ExclusionItems reason={reason} items={exclusions.filter((e) => e.reason === reason)} />,
            }))}
        />
      ) : null}

      <div id="tc-waived">
        {waived.length === 0 ? (
          <p>没有标为有意保留的值。在待绑定列表的「按修复」视图里展开一条，可以把整组标为有意保留。</p>
        ) : (
          <>
            <p>
              <span className="tabular-nums">{waived.length}</span> 处值被标为有意保留，例如给开发看的标注。它们不计入覆盖率，导出报告时会一并列出；标记只存在这台电脑的浏览器里。
              <button type="button" className="tc-fine-link" onClick={() => onWaive(waived.map(waiverKey), false)}>
                全部撤销
              </button>
            </p>
            <Accordion
              className="tc-fine-accordion"
              defaultOpen={-1}
              items={[
                {
                  id: 'waived',
                  title: '有意保留明细',
                  meta: `${waived.length} 处`,
                  content: <WaivedItems waived={waived} onWaive={onWaive} />,
                },
              ]}
            />
          </>
        )}
      </div>

      {uncertain.length > 0 ? (
        <>
          <p>
            <span className="tabular-nums">{uncertain.length}</span> 个图层规则拿不准，照常计入统计，建议人工看一眼：
          </p>
          <ul className="tc-fine-list">
            {uncertain.map((u) => (
              <FineRow
                key={`${u.kind}-${u.nodeId}`}
                name={u.path[u.path.length - 1] ?? u.nodeName}
                note={`${uncertainLabels[u.kind]} · ${u.detail}`}
                nodeId={nodeIdOf(u.nodeId, u.figmaUrl)}
                href={u.figmaUrl}
              />
            ))}
          </ul>
        </>
      ) : null}

      <p>
        键盘：在「按修复」视图里，J / K 切换到下一条或上一条并展开，O 在 Figma 中打开当前这条的第一处，Enter 展开或收起。
      </p>
    </section>
  );
}
