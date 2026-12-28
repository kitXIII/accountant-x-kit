/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Порт API на хосте; должен совпадать с публикацией в compose.yaml.
const apiTarget = `http://localhost:${process.env.APIPORT ?? '3000'}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Юнит-тесты лежат только в src/; e2e-тесты Playwright живут в client/e2e
    // и запускаются через `mise run check:e2e`.
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
  },
  server: {
    port: 8080,
    strictPort: true,
    proxy: {
      '/api': apiTarget,
      // Host не переписываем: Rails сравнивает Origin формы с Host при проверке CSRF.
      '/admin': { target: apiTarget, changeOrigin: false },
      '/assets': apiTarget,
    },
  },
})
