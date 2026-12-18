# Router

**AgentLog defaults for every project**

- Run `agent-log ctx` once at the start of a session. Use `--project <name>` when the project is known.
- When continuing earlier work, also run `agent-log resume` in the project and check the handoff against the current state.
- After each completed change to a machine, repo or plan, run `agent-log note "outcome, where, what's left"` before replying. Keep it to one line without secrets. Sessions are logged automatically.

**Pi agents**

Start each independent task in a fresh Pi session. In a reused tab run `/new` and verify the context reset before sending the brief. Keep earlier transcripts for resume.

Launch Pi workers with `ollama launch pi --model deepseek-v4.1-flash:1214-cloud` (zsh shortcut `pd`) or `pi --provider ollama --model deepseek-v4.1-flash:1214-cloud`. Verify the active provider and exact tag before assigning work. If the pinned release is unavailable, report it and leave the worker idle.

Keep worker communication brief. Give each worker a report path and put evidence, logs and detailed findings there. Send one line on completion or when blocked, with the result or decision needed and the path. Read only the relevant section. Skip routine updates and duplicate messages.

Open the one matching node in `~/.claude/nodes/`, follow at most one edge from it, then stop.

| When the question is about | Go to |
|---|---|
| What Mike knows, has read, or wrote down; research, notes, prior work | `nodes/obsidian.md` → the vault's own `Index.md` + `AGENTS.md` |
| What was done recently on any machine, by any agent; handoffs, resuming work | `nodes/agent-log.md` |
| Several agents on one repo; worktrees, committing, merging | `nodes/parallel-agents.md` |
| Cloning a repo, installing a package, running someone else's script | `nodes/external-code.md` |
| Language, package manager, env vars, file naming | `nodes/tooling.md` |
| Editing CLAUDE.md, skills, hooks, or memory | `nodes/config.md` |
| Who Mike is, which machine (sound and plugin work: Macs only, never the F3A), where things live, the owl | `nodes/mike.md` |

The vault at `~/Documents/TheVoid` is the default place to look for anything Mike already
knows — check it before answering from scratch or searching the web.

Project rules live in that project's own `CLAUDE.md`. Don't look for them here or copy them here.
