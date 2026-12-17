import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Configuration de Vitest (npm test) : DOM simulé par jsdom.
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
  },
})
