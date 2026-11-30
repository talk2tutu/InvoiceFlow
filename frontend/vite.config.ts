import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forward /api calls to the .NET API, so no CORS setup is needed
    proxy: { '/api': 'http://localhost:5132' },
  },
})