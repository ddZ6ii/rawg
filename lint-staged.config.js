import path from 'node:path'

// Workspace folder → pnpm package name. @rawg/shared is consumed by both
// apps, so a change there re-typechecks them too.
const packages = {
  frontend: ['frontend'],
  backend: ['backend'],
  'packages/shared': ['@rawg/shared', 'frontend', 'backend'],
}

/**
 * tsc can't typecheck single files against a tsconfig (file arguments make it
 * ignore the project config), and a change can break the files importing it.
 * So typecheck each whole package touched by the staged files instead.
 * @param {string[]} files absolute paths of staged files
 */
const typecheck = (files) => {
  const targets = new Set()
  for (const file of files) {
    const relative = path.relative(import.meta.dirname, file)
    for (const [folder, names] of Object.entries(packages)) {
      if (relative.startsWith(`${folder}/`))
        names.forEach((name) => targets.add(name))
    }
  }
  return [...targets].map((name) => `pnpm --filter ${name} run typecheck`)
}

/** @type {import('lint-staged').Configuration} */
export default {
  '*': 'prettier --write --ignore-unknown',
  '*.{ts,tsx,js,mjs,cjs}': 'eslint --fix --max-warnings=0 --no-warn-ignored',
  '*.{ts,tsx}': typecheck,
}
