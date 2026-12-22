#!/bin/bash
# Render the queue and its dependencies. No writes to the live home or chezmoi state.
set -euo pipefail
src=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'if command -v trash >/dev/null; then trash "$tmp"; else echo "Test files: $tmp"; fi' EXIT
export XDG_CACHE_HOME="$tmp/cache"
dest="$tmp/home"
mkdir -p "$dest"/{.agents/skills,.claude/skills,.local/bin,.local/lib,.gemini/config/rules,.claude/rules,.codex/agents,.config/herdr-core/templates}
touch "$tmp/config.toml"
cm() {
    chezmoi -c "$tmp/config.toml" --persistent-state "$tmp/state.boltdb" \
        --cache "$tmp/chezmoi" -S "$src" -D "$dest" --refresh-externals=never "$@"
}
targets=("$dest/.claude/skills/agent-team" "$dest/.agents/skills/agent-team" "$dest/.local/bin/agent-queue"
    "$dest/.local/lib/herdr-agent-team" "$dest/.codex/agents/code_reader.toml"
    "$dest"/{.claude,.gemini/config}/rules/{herdr-models,herdr-subagents}.md
    "$dest/.config/herdr-core/templates/sonnet-worker.md")
revision=$(sed -n 's/^revision=//p' "$src/.chezmoitemplates/agent-team.sh")
[[ $revision =~ ^[0-9a-f]{40}$ ]]
cm apply --exclude=scripts "${targets[@]}"
cache="$XDG_CACHE_HOME/chezmoi/agent-team.git"
check() {
    git --git-dir="$cache" cat-file blob "$revision:$1" > "$tmp/expected"
    test -s "$tmp/expected"
    cmp "$tmp/expected" "$dest/$2"
}
check bin/agent-queue .local/bin/agent-queue
test -x "$dest/.local/bin/agent-queue"
for path in SKILL.md references/{brief,council,operations,verify,workers}.md; do
    for root in .claude .agents; do
        check "skills/agent-team/$path" "$root/skills/agent-team/$path"
    done
done
for name in children counters monitor orchestration routing usage; do
    check "$name.py" ".local/lib/herdr-agent-team/$name.py"
done
check agents/code_reader.toml .codex/agents/code_reader.toml
check rules/claude-models.md .claude/rules/herdr-models.md
check rules/antigravity-models.md .gemini/config/rules/herdr-models.md
for root in .claude .gemini/config; do
    check rules/herdr-subagents.md "$root/rules/herdr-subagents.md"
done
grep -qx 'command: env CC_HINT_QUIET=1 zsh -lic cc' "$dest/.config/herdr-core/templates/sonnet-worker.md"
(cd "$dest" && HOME="$dest" PYTHONDONTWRITEBYTECODE=1 .local/bin/agent-queue list | grep -q 'no open tasks')
# A warm cache must need no network. A cold offline render must preserve the install.
export GIT_ALLOW_PROTOCOL=none
cm verify "${targets[@]}"
# A missing pin must not interrupt unrelated dotfiles or render partial targets.
XDG_CACHE_HOME="$tmp/cold" cm managed > "$tmp/managed"
grep -Fxq '.gitconfig' "$tmp/managed"
if grep -Eq '^\.(agents|claude)/skills/agent-team(/|$)|^\.local/bin/agent-queue$|^\.local/lib/herdr-agent-team|herdr-(models|subagents)\.md$|/code_reader\.toml$|/sonnet-worker\.md$' "$tmp/managed"; then
    echo "Missing release still managed" >&2
    exit 1
fi
XDG_CACHE_HOME="$tmp/cold" cm apply --exclude=scripts "$dest/.gitconfig"
cmp "$src/dot_gitconfig" "$dest/.gitconfig"
cm verify "${targets[@]}"
echo "Verified 25 files at $revision, executable mode, offline reuse and failed fetch."
