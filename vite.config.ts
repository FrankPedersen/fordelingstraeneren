import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// På GitHub Pages bygges med --base=/<repo>/ (se .github/workflows/pages.yml).
export default defineConfig({
  test: { setupFiles: ['./src/test-setup.ts'] },
  plugins: [
    react(),
    VitePWA({
      // En ny version vises som en knap øverst på siderne i stedet for at genindlæse midt i en session.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      // Skrifterne og DDS-wasm (Spilplan v2) gemmes offline sammen med resten af appen (SPEC-design-som-forsiden.md).
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,wasm,webp}', 'dagens.json'] },
      manifest: {
        name: 'Kontraktbridge – Trænere',
        short_name: 'Kontraktbridge',
        description: 'Træn hånd-fordelinger i bridge – fem minutter om dagen.',
        lang: 'da',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#f2f3f4',
        background_color: '#f2f3f4',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
