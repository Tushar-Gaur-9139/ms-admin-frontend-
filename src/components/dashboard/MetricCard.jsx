import './metric-card.css'

export default function MetricCard({ label, value, detail, tone }) {
  return (
    <article className="workspace-metric" data-tone={tone}>
      <h2>{label}</h2>
      <strong className="workspace-metric-value">{value}</strong>
      {detail && <div className="workspace-metric-detail">{detail}</div>}
    </article>
  )
}
