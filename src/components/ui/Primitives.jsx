export function Card({ className = '', ...props }) {
  return <article className={'premium-card ' + className} {...props} />
}

export function Badge({ tone = 'neutral', children }) {
  return <span className={'premium-badge premium-badge-' + tone}>{children}</span>
}

export function Button({ variant = 'secondary', className = '', ...props }) {
  return <button type="button" className={`admin-button premium-button premium-button-${variant} ${className}`} {...props} />
}

export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={'premium-skeleton ' + className} />
}

export function Toast({ children }) {
  return <div className="premium-toast" role="status">{children}</div>
}
