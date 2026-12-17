import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import LoadingScreen from '../components/LoadingScreen'
import { LoadError } from '../components/ui/LoadError'
import { Button } from '../components/ui/Button'

/** Session ouverte mais profil pas encore connu : sans le rôle, on ne sait pas
    quel espace ouvrir. On attend, ou on propose de réessayer. */
export default function ProfileGate() {
  const { profileError, refetchProfile, logout } = useAuth()
  const [retrying, setRetrying] = useState(false)
  if (!profileError) return <LoadingScreen />

  const retry = async () => {
    setRetrying(true)
    await refetchProfile()
    setRetrying(false)
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-lg">
        <LoadError what="votre profil" onRetry={retry} retrying={retrying} />
        <Button variant="ghost" onClick={logout} className="mt-3">Se déconnecter</Button>
      </div>
    </main>
  )
}
