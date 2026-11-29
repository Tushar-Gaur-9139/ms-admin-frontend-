import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Skeleton } from '../ui/Primitives'

function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return (
    <div className="dashboard-skeleton" role="status" aria-label="Loading admin workspace">
      <aside aria-hidden="true">
        <img src="/favicon.svg" width="36" height="36" alt="" />
        {[0, 1, 2, 3, 4, 5].map(index => <Skeleton key={index} />)}
      </aside>
      <div aria-hidden="true"><Skeleton /><Skeleton /><Skeleton /></div>
    </div>
  )
  if (!user) return <Navigate replace state={{ from: location }} to="/login" />

  return <Outlet />
}

export default RequireAuth
