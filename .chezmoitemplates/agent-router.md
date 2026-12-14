{{- /* The Claude router (private_dot_claude/CLAUDE.md) for Codex, Antigravity and opencode:
       same nodes, absolute paths, since those tools don't read from ~/.claude. */ -}}
{{- include "private_dot_claude/CLAUDE.md"
    | replace "| `nodes/" "| `~/.claude/nodes/"
    | replace "Editing CLAUDE.md, skills" "Editing CLAUDE.md / AGENTS.md / GEMINI.md, skills"
    | replace "that project's own `CLAUDE.md`" "that project's own `AGENTS.md` or `CLAUDE.md`" -}}
