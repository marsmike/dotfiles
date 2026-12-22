#!/bin/sh
# Render one file from the tested release. Bump this pin only after pushing it.
set -eu
revision=3e51b857c04eb86f7f48cd4a876d78fd5a960d51
url=https://github.com/marsmike/herdr-agent-team.git
cache=${XDG_CACHE_HOME:-"$HOME/.cache"}/chezmoi/agent-team.git
umask 077
export GIT_TERMINAL_PROMPT=0 GIT_NO_REPLACE_OBJECTS=1

# No checkout or branch tracking. Keep releases reachable for offline rollbacks.
prepare() {
    git --git-dir="$cache" cat-file -e "$revision^{commit}" 2>/dev/null && return 0
    git init --quiet --bare "$cache" &&
        git --git-dir="$cache" fetch --quiet --no-tags --depth=1 "$url" \
            "$revision:refs/releases/$revision"
}
if [ "$1" = --ready ]; then
    # .chezmoiignore calls this once, even when many templates need the pin.
    if prepare 2>/dev/null; then printf ready; fi
    exit 0
fi
exec git --git-dir="$cache" cat-file blob "$revision:$1"
