import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (requestPath) => requestPath.replace(/^\/api/, ''),
      },
    },
    // @rawg/shared is a workspace package, symlinked into node_modules —
    // un-ignore it so its rebuilt dist/ (via `tsc -b --watch`) actually
    // triggers Vite instead of being silently skipped like real
    // node_modules.
    watch: {
      ignored: ['!**/node_modules/@rawg/shared/**'],
    },
  },
  optimizeDeps: {
    // Excluding it stops Vite from pre-bundling it into a cached chunk —
    // without this, edits to packages/shared only show up after a manual
    // dev-server restart, since the cache doesn't invalidate on the
    // dependency's own file changes.
    exclude: ['@rawg/shared'],
  },
  test: {
    globals: true,
    // An interrupted Stryker run leaves copies of the tests behind
    exclude: [...configDefaults.exclude, '**/.stryker-tmp/**'],
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
    // Node ≥25 ships a global localStorage that replaces jsdom's (undefined without --localstorage-file)
    execArgv: ['--no-experimental-webstorage'],
    env: {
      // Local times are formatted in the machine's zone and locale: pin both so tests give the same result everywhere.
      // Node reads LC_ALL only at startup: this works because the default `forks` pool starts each worker as a new process
      TZ: 'UTC',
      LC_ALL: 'en_US.UTF-8',
    },
    // Without include, a file no test imports is left out instead of showing at 0%
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      // main.tsx only starts the app; the Playwright tests will run it
      exclude: [
        'src/tests/**',
        'src/routes/-tests',
        'src/shared/components/ui/',
        'src/routeTree.gen.ts',
        'src/main.tsx',
      ],
    },
  },
})
