# Router

**AgentLog defaults for every project**

- Run `agent-log ctx` once at the start of a session. Use `--project <name>` when the project is known.
- When continuing earlier work, also run `agent-log resume` in the project and check the handoff against the current state.
- After each completed change to a machine, repo or plan, run `agent-log note "outcome, where, what's left"` before replying. Keep it to one line without secrets. Sessions are logged automatically.

**Important files**

- Never overwrite, move or delete an important file: originals, masters, recordings, backups, NAS content, notes in the vault, secrets and anything you did not create in this task. No hook stops you, this rule does. Look at the target first, write a new file beside it, and ask Mike when only a replacement will do. Use `trash` instead of `rm`.

**Worker defaults**

For Herdr work, including delegation and worker replies, automatically use the `herdr` skill
before acting. Read `~/.agents/skills/herdr/SKILL.md` directly if discovery is unavailable.
Follow its live manuals and `~/.claude/nodes/parallel-agents.md`. Make worker tabs visible.
The controller owns integration. Workers stay within their briefs.

- Claude Code on Opus (`cco`) steers by default: it holds the plan, splits the work, starts the workers, integrates and verifies. Another agent coordinates only when Mike asks it to.
- Delegate without being asked when a task has two or more independent parts, or when a result needs a second model's view. Do small or tightly coupled work yourself. Prefer the other Macs for workers.
- Roles, each started with one `hc run` template: `pi-worker` (Pi, DeepSeek 1214) is the main worker, fast and good. `opus-worker` (Claude Code, Opus) takes complex work. `antigravity` (Gemini Neon) takes complex work and reviews. `astra-worker` (Codex, GPT-6.3 Astra High) gives an independent opinion and takes complex topics. Allow long quiet runs.
- Route permitted sensitive tasks such as authorized decryption only to Pi with `(ollama) deepseek-v4.1-flash:1214-cloud`. Keep secrets, keys and sensitive payloads local. Never substitute another model.
- Start fresh per task, verify the live model before briefing, and keep transcripts. Use short email-style Herdr messages with a subject, scope and report path. Reply once on completion or blockage. Keep logs in the report.
- Despawn each worker as soon as its result is checked and no follow-up is planned. Do not leave workers standing by.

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
