import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const isCapacitorBuild = process.env.CAPACITOR_BUILD === 'true';
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const appVersion = (process.env.VITE_APP_VERSION || pkg.version || '0.1.0').replace(/^v/i, '');

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: isCapacitorBuild
    ? []
    : [
        VitePWA({
          registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png', 'assets/title/title-bg.jpg'],
      manifest: {
        name: 'Der kleine Glückshof',
        short_name: 'Glückshof',
        description: 'Ein gemütliches Bauernhof-Spiel für kleine Entdecker',
        lang: 'de',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#3b6b2c',
        theme_color: '#4a7c38',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,webp,json,mp3,m4a}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/assets/audio/') ||
              url.pathname.startsWith('/assets/sfx/') ||
              url.pathname.startsWith('/assets/ambience/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'glueckshof-audio',
              expiration: {
                maxEntries: 250,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
});
