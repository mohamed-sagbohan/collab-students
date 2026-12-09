import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext(null)

const THEME_COLOR = {
  light: '#f6f3ee',
  dark: '#14120f',
}

export function ThemeProvider({ children }) {
  // Mode clair par défaut. Les anciennes valeurs « system » enregistrées
  // par la version précédente sont ramenées au clair : le thème n'est
  // plus choisi par le système d'exploitation.
  const [theme, setTheme] = useState(() =>
    localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
  )

  useEffect(() => {
    const root = document.documentElement
    const dark = theme === 'dark'

    root.classList.toggle('dark', dark)
    localStorage.setItem('theme', theme)

    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLOR[theme] ?? THEME_COLOR.light)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme doit être dans ThemeProvider')
  return ctx
}
