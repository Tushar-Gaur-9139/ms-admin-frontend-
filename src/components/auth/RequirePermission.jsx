import { Navigate, Outlet, useOutletContext } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { canViewPage } from '../../lib/adminConfig'

function RequirePermission({ page }) {
  const { user } = useAuth()
  const context = useOutletContext()

  if (!canViewPage(user, page)) return <Navigate replace to="/" />

  return <Outlet context={context} />
}

export default RequirePermission
