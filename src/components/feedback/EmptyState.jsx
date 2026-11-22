export default function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon size={20} aria-hidden="true" /></span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {children && <div className="empty-state-actions">{children}</div>}
    </div>
  )
}
