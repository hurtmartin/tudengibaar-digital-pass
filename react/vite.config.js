import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { devQRPlugin} from "react-dev-qr";
import { VitePWA } from 'vite-plugin-pwa'

// One setting for subpath deploys (e.g. BASE_PATH=/tudengibaar/); router + API prefix follow it
const base = process.env.BASE_PATH ?? "/"

// https://vite.dev/config/
export default defineConfig({
  build: {
    outDir: "build"
  },
  base,
  server: {
    proxy: { "/api": "http://localhost:8787" },
  },
  plugins: [
    react(),
    tailwindcss(),
    devQRPlugin(),
    // Service worker: after the first visit every page, font and logo opens without a network
    // (rescan or reload on dead Wi-Fi). The contest API stays network-only so votes are never stale.
    VitePWA({
      registerType: 'autoUpdate', // a new deploy takes over on the next page load
      manifest: false, // offline only; not an installable app
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallbackDenylist: [new RegExp(`^${base}api/`)],
      },
    }),
  ],
})
