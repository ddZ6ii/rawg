export default {
  // pnpm's strict node_modules: Stryker can't discover its plugins
  plugins: ['@stryker-mutator/vitest-runner'],
  testRunner: 'vitest',
  // Not Stryker's default (threads): LC_ALL in vite.config.ts only applies to a new process
  vitest: { pool: 'forks' },
  // Fixed, not derived from the CPU count: too many workers cause timeouts, which count as killed
  concurrency: 4,
  incremental: true,
  reporters: ['clear-text', 'progress', 'html', 'json'],
  ignorePatterns: ['.env', 'coverage', 'dist'],
  // Same scope as test.coverage in vite.config.ts, so the two results compare.
  // Unlike Vitest, Stryker mutates test files unless they are excluded
  mutate: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/main.tsx',
    '!src/routes/-tests/**',
    '!src/routeTree.gen.ts',
    '!src/shared/components/ui/**',
    '!src/tests/**',
  ],
}
