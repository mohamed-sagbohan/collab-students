import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { ConfirmProvider } from './components/ui/ConfirmDialog'
import { ToastProvider } from './components/ui/Toast'
import { CallProvider } from './components/calls/CallProvider'
import { router } from './routes'
import './index.css'

// Purge les anciens caches runtime Supabase créés par les versions
// précédentes du service worker : ils pouvaient conserver des réponses
// REST et des fichiers privés après une déconnexion. Le SW actuel ne les
// recrée plus (voir vite.config.js).
if ('caches' in window) {
  void caches.delete('supabase-api')
  void caches.delete('supabase-storage')
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1 },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ConfirmProvider>
            <ToastProvider>
              {/* Au-dessus du routeur : un appel entrant doit sonner quelle
                  que soit la page (tableau de bord, leçon, éditeur…). */}
              <CallProvider>
                <RouterProvider router={router} />
              </CallProvider>
            </ToastProvider>
          </ConfirmProvider>
        </AuthProvider>
        {/* Devtools uniquement en développement : en production, le bouton
            flottant n'a rien à faire dans l'interface. Placé en bas à gauche
            car le widget de chat occupe le coin inférieur droit. */}
        {import.meta.env.DEV && (
          <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
        )}
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
)
