import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    // Testler aynı SQLite dosyasını paylaşıyor; dosyalar sırayla koşmalı.
    fileParallelism: false,
    env: {
      DATABASE_URL: 'file:./test.db?connection_limit=1',
      ADMIN_PASSWORD: 'test-admin-sifresi',
      ADMIN_SECRET: 'test-secret-0123456789abcdef',
    },
    typecheck: {
      enabled: true,
      include: ['tests/**/*.test.ts'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
