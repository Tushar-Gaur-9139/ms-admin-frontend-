import LoadingDots from './LoadingDots'

export default function PageDataLoading({ label, compact = false }) {
  return (
    <div className={`admin-page-loader${compact ? ' admin-page-loader-compact' : ''}`} role="status">
      <LoadingDots />
      <span>{label}</span>
    </div>
  )
}
