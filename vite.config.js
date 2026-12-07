import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons.svg'],
      manifest: {
        name: 'LearnIT',
        short_name: 'LearnIT',
        description: 'Plateforme d\'initiation à l\'informatique',
        theme_color: '#f97316',
        background_color: '#0d0f17',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'fr',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Captures du guide : lourdes et lazy-loadées — pas de pré-téléchargement.
        globIgnores: ['**/guide/**'],
        // Pas de runtimeCaching sur les API Supabase : les réponses REST et
        // les fichiers privés (chat, audio) ne doivent jamais rester dans le
        // Cache Storage après une déconnexion sur un appareil partagé.
        // Seul l'app shell (JS/CSS/HTML public) est précaché.
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Vite 8 s'appuie sur Rolldown : `codeSplitting` remplace l'ancien
    // `manualChunks` (déprécié). On isole les grosses dépendances pour que
    // le chunk applicatif reste petit et que les vendors soient bien cachés.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
              priority: 30,
            },
            {
              name: 'supabase-vendor',
              test: /node_modules[\\/]@supabase[\\/]/,
              priority: 20,
            },
            {
              name: 'query-vendor',
              test: /node_modules[\\/]@tanstack[\\/]/,
              priority: 20,
            },
            {
              name: 'ui-vendor',
              test: /node_modules[\\/](lucide-react|class-variance-authority|clsx|tailwind-merge)[\\/]/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  server: {
    allowedHosts: true,
    watch: {
      // Sorties Playwright : volumineuses et verrouillées pendant l'écriture
      // (EBUSY sous Windows, fatal pour le watcher) — rien à surveiller là.
      ignored: ['**/playwright-report/**', '**/test-results/**', '**/e2e/.auth/**'],
    },
  },
})
