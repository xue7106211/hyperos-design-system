import { SeverityBadge, StateMark, TokenText, ValueText } from './primitives';

/**
 * 首页示例：报告两部分各一条。待绑定评估是「按修复」的一行（值 + 状态 + 库里最接近的 Token），
 * 报告里这部分没有点位配图，示例也不画；准确性评估左边是代码画的手机局部，红框和点位配图同一个样式。
 */
export function SampleFinding() {
  return (
    <figure className="tc-sample" aria-label="检查结果示例">
      <p className="tc-sample-part">待绑定评估</p>
      <div className="tc-sample-fix">
        <p className="tc-sample-head">
          <span className="tc-sample-title">
            <ValueText value="#E8E8E8" />
          </span>
          <span className="tc-sample-cat">填充</span>
          <StateMark state="unbound" />
          <span className="tc-sample-count">6 处</span>
        </p>
        <dl className="tc-kv tc-sample-kv">
          <dt>最接近</dt>
          <dd>
            <TokenText text="miuix_comp_search_color_fill_flat_enabled" />
          </dd>
        </dl>
      </div>

      <p className="tc-sample-part tc-sample-part--split">准确性评估</p>
      <div className="tc-sample-shot" aria-hidden>
        <div className="tc-sample-screen">
          <p className="tc-sample-appbar">笔记</p>
          <div className="tc-sample-search">搜索</div>
          <div className="tc-sample-card">
            <span className="tc-sample-line tc-sample-line--title" />
            <span className="tc-sample-line" />
            <span className="tc-sample-line tc-sample-line--short" />
          </div>
          <div className="tc-sample-card">
            <span className="tc-sample-line tc-sample-line--title" />
            <span className="tc-sample-line tc-sample-line--short" />
          </div>
          <div className="tc-sample-bar">
            <span className="tc-preview-mark tc-sample-mark" />
            <span className="tc-sample-dot" />
            <span className="tc-sample-dot" />
            <span className="tc-sample-dot" />
          </div>
        </div>
      </div>
      <figcaption className="tc-sample-body">
        <p className="tc-sample-head">
          <span className="tc-sample-title">组件内部用了 margin</span>
          <SeverityBadge severity="warning" />
        </p>
        <p className="tc-sample-desc">margin 只用于页面级容器的左右两侧，组件内部的左右内边距应使用 padding/horizontal</p>
        <dl className="tc-kv tc-sample-kv">
          <dt>字段</dt>
          <dd>
            <code className="tc-token">paddingLeft</code>
          </dd>
          <dt>当前</dt>
          <dd>
            <TokenText text="miuix_sys_space_margin_sm" />
          </dd>
          <dt>建议</dt>
          <dd>
            <TokenText text="miuix_sys_space_container_padding_horizontal_md" />
          </dd>
        </dl>
      </figcaption>
      <p className="tc-sample-scope">
        <span className="tc-sample-scope-label">不统计</span>
        画板外的标题和说明、MIUIX 组件实例、插图与矢量、标注
      </p>
    </figure>
  );
}
