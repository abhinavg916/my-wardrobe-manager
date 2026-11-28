import { defineConfig } from 'vitest/config'

// Kept separate from vite.config.ts so tests don't run the router/Tailwind plugins.
export default defineConfig({
  test: {
    include: ['shared/**/*.test.ts', 'server/**/*.test.ts'],
    environment: 'node',
  },
})
