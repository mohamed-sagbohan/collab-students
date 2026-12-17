import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import LoadingScreen from '../components/LoadingScreen'
import ProfileGate from './ProfileGate'

export function ProtectedRoute({ role }) {
  const { user, profile, loading } = useAuth()

  if (loading) return <LoadingScreen />

  if (!user) return <Navigate to="/login" replace />
  if (!profile) return <ProfileGate />
  if (role && profile.role !== role) return <Navigate to="/" replace />

  return <Outlet />
}
