import { Link } from 'react-router-dom'

function Brand({ compact = false }) {
  return (
    <Link className="brand" to="/" aria-label="M.S. Enterprises admin home">
      <img className={`brand-logo${compact ? ' brand-logo-compact' : ''}`} src="/favicon.svg" alt="" width="40" height="40" />
      {!compact && <span className="brand-wordmark"><strong>M.S. Enterprises</strong><small>Admin Portal</small></span>}
    </Link>
  )
}

export default Brand
