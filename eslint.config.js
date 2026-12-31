import js from '@eslint/js'
import importX from 'eslint-plugin-import-x'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import perfectionist from 'eslint-plugin-perfectionist'
import react from 'eslint-plugin-react'
import reactDom from 'eslint-plugin-react-dom'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import reactX from 'eslint-plugin-react-x'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import { readFileSync } from 'node:fs'
import tseslint from 'typescript-eslint'

// eslint-plugin-react's `version: 'detect'` does a plain `require('react')`,
// which only walks up from its own node_modules — pnpm's per-package
// isolation means that never reaches frontend/node_modules/react. Derive
// the version straight from frontend/package.json instead, so it tracks
// future React bumps there without needing manual edits here.
const { dependencies: frontendDependencies } = JSON.parse(
  readFileSync(new URL('./frontend/package.json', import.meta.url), 'utf-8'),
)
const reactVersion = frontendDependencies.react.replace(/^[\^~]/, '')

// group-exports misses both: a lone `export { Foo }` list, and an inline
// export next to a type export (it groups type exports separately).
const singleExportList = {
  selector:
    'ExportNamedDeclaration[declaration=null][source=null][specifiers.length=1]',
  message: 'Declare a single export inline: `export function Foo`.',
}
const inlineAmongMany = {
  selector:
    'Program:has(> ExportNamedDeclaration ~ ExportNamedDeclaration) > ExportNamedDeclaration[declaration!=null]',
  message: 'A file with several exports ends with one `export { … }` list.',
}

export default defineConfig([
  globalIgnores([
    '**/dist',
    '**/coverage',
    '**/reports',
    '**/.stryker-tmp',
    'frontend/src/routeTree.gen.ts',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      react.configs.flat.recommended,
      react.configs.flat['jsx-runtime'],
      jsxA11y.flatConfigs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      reactDom.configs.recommended,
      reactX.configs['strict-type-checked'],
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // No manual `plugins` key needed — the flat configs above register them
    rules: {
      'react-x/no-class-component': 'warn',
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/no-dynamic-delete': 'warn',
      '@typescript-eslint/no-misused-promises': [
        2,
        {
          checksVoidReturn: {
            attributes: false,
          },
        },
      ],
      // TanStack Router control flow relies on throwing `redirect()` and
      // `notFound()`, which return non-Error objects.
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: 'Redirect',
            },
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: 'NotFoundError',
            },
          ],
        },
      ],
      // Allow unused variables only when prefixed with '_'.
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
    settings: {
      react: {
        version: reactVersion,
        defaultVersion: '19',
      },
    },
  },
  {
    files: ['**/*.{js,ts,tsx}'],
    plugins: { 'import-x': importX, perfectionist },
    rules: {
      // Four groups: external packages, workspace packages, `@/` alias,
      // relative. Plain side-effect imports (polyfills, test matchers) go
      // first, since later imports may rely on them; stylesheets go last,
      // since their order is the cascade order.
      'perfectionist/sort-imports': [
        'error',
        {
          type: 'alphabetical',
          internalPattern: ['^@/'],
          customGroups: [
            { groupName: 'workspace', elementNamePattern: '^@rawg/' },
          ],
          groups: [
            'side-effect',
            ['builtin', 'external'],
            'workspace',
            'internal',
            ['parent', 'sibling', 'index'],
            'unknown',
            'side-effect-style',
          ],
          newlinesBetween: 1,
        },
      ],
      'perfectionist/sort-named-imports': ['error', { type: 'alphabetical' }],
      'import-x/no-default-export': 'error',
      'import-x/group-exports': 'error',
      'import-x/exports-last': 'error',
      'no-restricted-syntax': ['error', singleExportList, inlineAmongMany],
    },
  },
  {
    // shadcn CLI output ends with `export { Button }`. Rewriting it would
    // make every `shadcn add` fail lint, so generated components keep it.
    files: ['frontend/src/shared/components/ui/**'],
    rules: { 'no-restricted-syntax': ['error', inlineAmongMany] },
  },
  {
    // Tools that load these files expect a default export.
    files: ['**/*.config.{js,ts}'],
    rules: { 'import-x/no-default-export': 'off' },
  },
])
