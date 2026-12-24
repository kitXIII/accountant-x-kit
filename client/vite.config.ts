/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['e2e/**', 'node_modules/**'],
  },
  server: {
    port: 8080,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:3000',
      // Host не переписываем: Rails сравнивает Origin формы с Host при проверке CSRF.
      '/admin': { target: 'http://localhost:3000', changeOrigin: false },
      '/assets': 'http://localhost:3000',
    },
  },
})
