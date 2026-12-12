#!/usr/bin/env bash
# PreToolUse guard: agents open pull requests, humans merge them. The agent
# runs with the maintainer's gh login, which can bypass the dev/main rulesets,
# so GitHub alone would let it merge (even with failing checks).
# Best effort: it reads command text, so it stops mistakes, not determined
# evasion.
# Fail closed: without jq the command text would be empty and pass the guard.
if ! command -v jq >/dev/null; then
  echo "Blocked: jq is not installed, so this guard can't read the command. Ask the user to install jq." >&2
  exit 2
fi

cmd=$(jq -r '.tool_input.command // empty')

block() {
  echo "Blocked: $1. Agents must not merge pull requests; leave the merge to a human." >&2
  exit 2
}

# Heredoc bodies are data (commit messages, PR bodies) and are dropped, unless
# the heredoc feeds a shell (sh/bash/zsh), which would execute it. Backtick
# spans are markdown code and are dropped too. Quoted strings are dropped only
# for the subcommand check (a commit message may mention it), not for API
# paths (often quoted).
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

# gh pr merge, including --auto and --admin.
grep -Eq '\bgh\b[^;&|]*\bpr[[:space:]]+merge\b' <<<"$unquoted" &&
  block "gh pr merge"

# REST: PUT /repos/{owner}/{repo}/pulls/{n}/merge, POST /repos/{owner}/{repo}/merges.
grep -Eq '\bgh\b[^;&|]*\bapi\b[^;&|]*/(pulls/[^/[:space:]]+/merge|merges)\b' <<<"$nocode" &&
  block "merging through the GitHub REST API"

# GraphQL merge and auto-merge mutations.
grep -Eq '\b(mergePullRequest|enablePullRequestAutoMerge|mergeBranch)\b' <<<"$nocode" &&
  block "merging through the GitHub GraphQL API"

exit 0
