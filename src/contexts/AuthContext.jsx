import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = async (userId) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data)
  }

  useEffect(() => {
    let cancelled = false

    const applySession = (session) => {
      if (cancelled) return
      setUser(session?.user ?? null)
      if (!session?.user) {
        setProfile(null)
        setLoading(false)
        return
      }
      fetchProfile(session.user.id).finally(() => {
        if (!cancelled) setLoading(false)
      })
    }

    supabase.auth.getSession()
      .then(({ data: { session } }) => applySession(session))
      .catch(() => { if (!cancelled) setLoading(false) })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // INITIAL_SESSION est déjà couvert par getSession() ci-dessus.
      if (event === 'INITIAL_SESSION') return
      // On diffère : le callback est exécuté pendant que Supabase tient son
      // verrou d'authentification, et fetchProfile rappelle le client
      // (interblocage possible, page bloquée sur « Chargement... »).
      setTimeout(() => applySession(session), 0)
    })

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  // captchaToken (optionnel) : jeton Turnstile exigé par Supabase quand la
  // protection CAPTCHA est activée dans le dashboard — voir components/Turnstile.jsx.
  const login = async ({ email, password, captchaToken }) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    })
    if (error) throw error
    await fetchProfile(data.user.id)
    return data.user
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }

  const register = async ({ name, email, password, captchaToken }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        captchaToken,
      },
    })
    if (error) throw error
    return data.user
  }

  const sendPasswordReset = async (email, captchaToken) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
      captchaToken,
    })
    if (error) throw error
  }

  const updatePassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw error
  }

  // Réaligne `profile` après une modification qui ne passe pas par un
  // événement auth (ex. bascule d'une préférence) — les mises à jour de
  // rôle/mot de passe passent déjà par onAuthStateChange ou fetchProfile.
  const refetchProfile = () => user && fetchProfile(user.id)

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, register, sendPasswordReset, updatePassword, refetchProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return context
}
