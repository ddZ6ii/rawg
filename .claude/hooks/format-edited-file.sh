#!/usr/bin/env bash
# PostToolUse: format and lint-fix each file an agent edits, the way the
# pre-commit hook would, so it never works on unsorted imports or
# unformatted code until the next commit. Problems Prettier or ESLint can't
# fix (syntax errors, default exports…) go back to the agent through exit
# code 2.
if ! command -v jq >/dev/null; then
  # Exit 1: a notice for the user, who has to install it, not the agent.
  echo "format-edited-file: jq is not installed, so edited files are not formatted or lint-fixed" >&2
  exit 1
fi

file=$(jq -r '.tool_input.file_path // empty')

case "$file" in
"$CLAUDE_PROJECT_DIR"/*) ;;
*) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0

# Direct binaries: npx adds ~0.2 s per call just to find them, and without a
# TTY it would silently download a missing package, skipping the lockfile.
bin=node_modules/.bin

if [ ! -x "$bin/prettier" ] || [ ! -x "$bin/eslint" ]; then
  # Exit 1: a notice for the user, who has to install them, not the agent.
  echo "format-edited-file: dependencies are not installed, run \`pnpm install\`" >&2
  exit 1
fi

if ! out=$("$bin/prettier" --write --ignore-unknown -- "$file" 2>&1 >/dev/null); then
  echo "Prettier failed on $file:" >&2
  echo "$out" >&2
  exit 2
fi

case "$file" in
*.ts | *.tsx | *.js | *.mjs | *.cjs) ;;
*) exit 0 ;;
esac

if ! out=$("$bin/eslint" --fix --max-warnings=0 --no-warn-ignored -- "$file" 2>&1); then
  echo "ESLint problems left in $file after --fix:" >&2
  echo "$out" >&2
  exit 2
fi

exit 0
