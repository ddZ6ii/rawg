#!/usr/bin/env bash
# PostToolUse: format and lint-fix each file an agent edits, the way the
# pre-commit hook would, so it never works on unsorted imports or
# unformatted code until the next commit. ESLint problems that --fix can't
# solve (e.g. default exports) go back to the agent through exit code 2.
file=$(jq -r '.tool_input.file_path // empty')

case "$file" in
"$CLAUDE_PROJECT_DIR"/*) ;;
*) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0

npx prettier --write --ignore-unknown -- "$file" >/dev/null

case "$file" in
*.ts | *.tsx | *.js | *.mjs | *.cjs) ;;
*) exit 0 ;;
esac

if ! out=$(npx eslint --fix --max-warnings=0 --no-warn-ignored -- "$file" 2>&1); then
  echo "ESLint problems left in $file after --fix:" >&2
  echo "$out" >&2
  exit 2
fi

exit 0
