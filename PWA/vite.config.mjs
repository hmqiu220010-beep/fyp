import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const API_PORT = process.env.API_PORT || 8001

export default defineConfig({
  plugins: [react()],
  // Read settings from the project's .env (next to the Gemini key).
  // Only VITE_* values reach the browser; GEMINI_API_KEY stays on the server.
  envDir: '..',
  server: {
    // Listen on all networks: localhost on this computer, your IP on phones (same Wi-Fi).
    host: true,
    // Allow VS Code port forwarding links (e.g. https://xxxx-8000.euw.devtunnels.ms).
    allowedHosts: ['.devtunnels.ms'],
    port: Number(process.env.PORT || 8000),
    strictPort: true,
    // The skin analysis runs in Python (server.py); send /api calls there.
    proxy: { '/api': `http://127.0.0.1:${API_PORT}` }
  }
})
