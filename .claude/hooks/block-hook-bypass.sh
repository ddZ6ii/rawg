#!/usr/bin/env bash
# PreToolUse guard: stop agents from skipping the husky hooks that gate
# their commits and pushes (see .husky/pre-commit and .husky/pre-push).
# Best effort: it reads command text, so it stops mistakes, not determined
# evasion. GitHub rulesets on dev/main remain the real barrier.
# Fail closed: without jq the command text would be empty and pass the guard.
if ! command -v jq >/dev/null; then
  echo "Blocked: jq is not installed, so this guard can't read the command. Ask the user to install jq." >&2
  exit 2
fi

cmd=$(jq -r '.tool_input.command // empty')

block() {
  echo "Blocked: $1. Fix the failing check instead of bypassing git hooks." >&2
  exit 2
}

# Backtick spans are markdown code in docs/heredoc prose: drop them everywhere.
# Quoted strings are dropped only for flag checks (a commit message may
# mention a flag), not for env/config checks (values are often quoted).
# Heredoc bodies are data (commit messages, python scripts) and are dropped,
# unless the heredoc feeds a shell (sh/bash/zsh), which would execute it.
nohd=$(awk '
  inhd { if ($0 ~ "^[ \t]*" term "$") inhd = 0; next }
  {
    print
    if (match($0, /<<-?[ \t]*["\047]?[A-Za-z_][A-Za-z0-9_]*/) && $0 !~ /(^|[ \t|;&\/])(ba|z)?sh([ \t]|$)/) {
      term = substr($0, RSTART, RLENGTH); sub(/^<<-?[ \t]*["\047]?/, "", term); inhd = 1
    }
  }' <<<"$cmd")
nocode=$(sed -E "s/\`[^\`]*\`//g" <<<"$nohd")
unquoted=$(sed -E "s/\"[^\"]*\"//g; s/'[^']*'//g" <<<"$nocode")

# Hiding the agent from the hooks (they key on CLAUDECODE).
grep -Eq 'CLAUDECODE|\benv[[:space:]]+(-[a-zA-Z]*i\b|--ignore-environment)' <<<"$nocode" &&
  block "changing the agent environment"

# Redirecting or disabling hooks: core.hooksPath (keys are case-insensitive),
# config injected through the environment, husky's off switch.
grep -Eiq 'hookspath' <<<"$nocode" && block "changing core.hooksPath"
grep -Eq 'GIT_CONFIG_(PARAMETERS|COUNT|KEY_|VALUE_)|HUSKY=' <<<"$nocode" &&
  block "overriding git or husky configuration"

# --no-verify, including the abbreviations git accepts (--no-verif, --no-v…),
# in the same command segment as git.
grep -Eq -- '\bgit\b[^;&|]*[[:space:]]--no-v[a-z-]*' <<<"$unquoted" &&
  block "--no-verify"

# -n (short for --no-verify) on commit, alone or in a cluster such as -nm.
grep -Eq -- '\bgit\b[^;&|]*\bcommit\b[^;&|]*[[:space:]]-[a-zA-Z]*n[a-zA-Z]*([[:space:]]|$)' <<<"$unquoted" &&
  block "git commit -n"

exit 0
