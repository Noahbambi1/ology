import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

// Commits on main are numbered by count; that number is the build the player sees.
const build = (() => { try { return execSync('git rev-list --count HEAD').toString().trim(); } catch { return 'dev'; } })();

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(`build ${build}`) },
  plugins: [
    react(),
    // The installable web app. `autoUpdate` means a phone that has it on the home screen
    // picks up each deploy by itself: the new version is fetched in the background and
    // takes over on the next launch (see src/update.ts).
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Ology',
        short_name: 'Ology',
        description: 'Famous logic puzzles, posed cold. You do the thinking.',
        lang: 'en',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fdf4df',
        theme_color: '#fdf4df',
        categories: ['games', 'puzzle'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // Relative base so the same build works on a static host and inside a Capacitor shell.
  base: './',
  build: { target: 'es2022', outDir: 'dist' },
});
