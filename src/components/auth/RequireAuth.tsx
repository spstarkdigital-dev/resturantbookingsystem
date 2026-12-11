import { Navigate, useLocation } from 'react-router-dom'
import { getToken, getUser, type AuthUser } from '../../services/apiClient'

export default function RequireAuth({
  children,
  roles,
}: {
  children: React.ReactNode
  roles?: AuthUser['role'][]
}) {
  const location = useLocation()
  const token = getToken()
  const user = getUser()

  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !roles.includes(user.role)) {
    if (user.role === 'customer') return <Navigate to="/book" replace />
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}
