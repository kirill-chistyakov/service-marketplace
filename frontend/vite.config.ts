import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // /v1 goes to the Prism mock (npm run mock), or to the API when API_URL is set. ws: the messages socket.
    proxy: { '/v1': { target: process.env.API_URL ?? 'http://127.0.0.1:4010', ws: true } },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
