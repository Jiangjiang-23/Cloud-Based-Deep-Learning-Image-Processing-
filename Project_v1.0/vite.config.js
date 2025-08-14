// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    strictPort: true,
    allowedHosts: ['.ngrok-free.app'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup/vitest.setup.js',
    css: true,
    globals: true,
    coverage: {
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{js,jsx,ts,tsx}', 'App.jsx', 'pages/**/*.{jsx,tsx}'],
    },
  },
})
