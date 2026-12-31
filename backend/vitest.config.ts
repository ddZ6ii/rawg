import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Explicit, rather than relying on vitest's default excludes — the
    // compiled `tsc -b` output previously leaked a duplicate `dist/**`
    // copy of every test file into the discovered set.
    // An interrupted Stryker run also leaves copies of the tests behind.
    exclude: ['**/node_modules/**', '**/dist/**', '**/.stryker-tmp/**'],
    env: { RAWG_API_KEY: 'test-key' },
    setupFiles: './src/tests/setup.ts',
    // Without include, a file no test imports is left out instead of showing at 0%
    coverage: {
      include: ['src/**/*.ts'],
      // index.ts only starts the app; the Playwright tests will run it
      exclude: ['src/tests/**', 'src/index.ts'],
    },
  },
})
