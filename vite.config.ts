import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Hono API listens on localhost only; Vite forwards /api and /images to it,
// so `npm run dev:lan` exposes the UI to the LAN without exposing the API directly.
const apiTarget = `http://127.0.0.1:${process.env.PORT ?? '3001'}`

export default defineConfig({
  plugins: [
    // Must come before the React plugin.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: { tsconfigPaths: true },
  server: {
    proxy: {
      '/api': apiTarget,
      '/images': apiTarget,
    },
  },
})
