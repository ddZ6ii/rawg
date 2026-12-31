export default {
  // pnpm's strict node_modules: Stryker can't discover its plugins
  plugins: ['@stryker-mutator/vitest-runner'],
  testRunner: 'vitest',
  // Vitest's default pool, not Stryker's (threads): tests run as in `pnpm run test`
  vitest: { pool: 'forks' },
  // Fixed, not derived from the CPU count: too many workers cause timeouts, which count as killed
  concurrency: 4,
  incremental: true,
  reporters: ['clear-text', 'progress', 'html', 'json'],
  ignorePatterns: ['.env', 'coverage', 'dist'],
  // Same scope as test.coverage in vitest.config.ts, so the two results compare.
  // Unlike Vitest, Stryker mutates test files unless they are excluded
  mutate: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
    '!src/tests/**',
    '!src/index.ts',
  ],
}
