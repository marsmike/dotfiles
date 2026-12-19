# Router

**AgentLog defaults for every project**

- Run `agent-log ctx` once at the start of a session. Use `--project <name>` when the project is known.
- When continuing earlier work, also run `agent-log resume` in the project and check the handoff against the current state.
- After each completed change to a machine, repo or plan, run `agent-log note "outcome, where, what's left"` before replying. Keep it to one line without secrets. Sessions are logged automatically.

**Worker defaults**

For Herdr work, including delegation and worker replies, automatically use the `herdr` skill
before acting. Read `~/.agents/skills/herdr/SKILL.md` directly if discovery is unavailable.
Follow its live manuals and `~/.claude/nodes/parallel-agents.md`. Make worker tabs visible.
The controller owns integration. Workers stay within their briefs.

- Use Claude Code via `cco` or `ccf` for demanding reasoning, design and review. Allow long quiet runs. Use `ag` for an independent Antigravity perspective and Pi for bounded implementation and measurements.
- Route permitted sensitive tasks such as authorized decryption only to Pi with `(ollama) deepseek-v4.1-flash:1214-cloud`. Keep secrets, keys and sensitive payloads local. Never substitute another model.
- Start fresh per task, verify the live model before briefing, and keep transcripts. Use short email-style Herdr messages with a subject, scope and report path. Reply once on completion or blockage. Keep logs in the report.

Open the one matching node in `~/.claude/nodes/`, follow at most one edge from it, then stop.

| When the question is about | Go to |
|---|---|
| What Mike knows, has read, or wrote down; research, notes, prior work | `nodes/obsidian.md` → the vault's own `Index.md` + `AGENTS.md` |
| What was done recently on any machine, by any agent; handoffs, resuming work | `nodes/agent-log.md` |
| Herdr workers, model routing, cross-machine sync, worktrees, committing, merging | `nodes/parallel-agents.md` |
| Cloning a repo, installing a package, running someone else's script | `nodes/external-code.md` |
| Language, package manager, env vars, file naming | `nodes/tooling.md` |
| Editing CLAUDE.md, skills, hooks, or memory | `nodes/config.md` |
| Who Mike is, which machine (sound and plugin work: Macs only, never the F3A), where things live, the owl | `nodes/mike.md` |

The vault at `~/Documents/TheVoid` is the default place to look for anything Mike already
knows — check it before answering from scratch or searching the web.

Project rules live in that project's own `CLAUDE.md`. Don't look for them here or copy them here.
