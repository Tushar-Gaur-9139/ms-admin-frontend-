import LoadingDots from '../feedback/LoadingDots'

function SessionLoading() {
  return (
    <main className="app-loading" role="status" aria-label="Loading">
      <div className="app-loading-content">
        <img className="app-loading-logo" src="/favicon.svg" alt="M.S. Enterprises" />
        <LoadingDots />
      </div>
    </main>
  )
}

export default SessionLoading

