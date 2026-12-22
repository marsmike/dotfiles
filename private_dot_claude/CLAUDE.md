# Router

**AgentLog defaults for every project**

- Run `agent-log ctx` once at the start of a session. Use `--project <name>` when the project is known.
- When continuing earlier work, also run `agent-log resume` in the project and check the handoff against the current state.
- After each completed change to a machine, repo or plan, run `agent-log note "outcome, where, what's left"` before replying. Keep it to one line without secrets. Sessions are logged automatically.

**Important files**

- Never overwrite, move or delete an important file: originals, masters, recordings, backups, NAS content, notes in the vault, secrets and anything you did not create in this task. No hook stops you, this rule does. Look at the target first, write a new file beside it, and ask Mike when only a replacement will do. Use `trash` instead of `rm`.

**Worker defaults**

For delegation, worker replies and anything in Herdr, use our `agent-team` skill before acting. If it isn't
listed, read `~/.agents/skills/agent-team/SKILL.md` directly. It holds roles, limits, briefs and checks, and points to Herdr's own manuals.

- Claude Code on Opus (`cco`) steers by default: it holds the plan, splits the work, starts the workers, integrates and verifies. Another agent coordinates only when Mike asks it to. Workers stay within their briefs.
- Keep the controller focused on scope, decisions, integration and verification. Handle quick lookups directly. Send substantial routine work through agent-queue to Pi by default, or Sonnet 5.6 (`sonnet-worker`) on the Claude subscription. Only the controller starts workers. Split independent deliverables across ready hosts, one writer per file. Use Macs for plugins and mbp14.home for audio and video renders.
- Start native subagents only for a clear benefit. Give each a fresh, self-contained brief. In Codex always pass `fork_turns="none"`. Never inherit or paste the chat. If fresh context is unavailable, use a fresh queue worker or check directly.
- Filter tool output at source. Start with counts, relevant lines and failures. Read deeper only to resolve a specific question. Keep logs in files. Report the result, evidence path and blockers briefly.
- Route permitted sensitive tasks such as authorized decryption only to Pi with `(ollama) deepseek-v4.1-flash:1214-cloud`. Keep secrets, keys and sensitive payloads local. Never substitute another model.
- An **agent council** (the skill's `references/council.md`) asks five models the same question. It is expensive and only
  for the rare moment when Mike must decide which direction a project takes. Never start one without his yes.
- Hand work over and talk to workers only through `agent-queue`. Never type into another agent's chat while it works, and never into a controller's.
- Check every result yourself, then close its task, which despawns the worker. Do not leave workers standing by.

Open the one matching node in `~/.claude/nodes/`, follow at most one edge from it, then stop.

| When the question is about | Go to |
|---|---|
| What Mike knows, has read, or wrote down; research, notes, prior work | `nodes/obsidian.md` → the vault's own `Index.md` + `AGENTS.md` |
| What was done recently on any machine, by any agent; handoffs, resuming work | `nodes/agent-log.md` |
| Herdr workers, model routing, second opinions | the `agent-team` skill |
| Worktrees, cross-machine sync, committing, merging | `nodes/parallel-agents.md` |
| Cloning a repo, installing a package, running someone else's script | `nodes/external-code.md` |
| Language, package manager, env vars, file naming | `nodes/tooling.md` |
| Editing CLAUDE.md, skills, hooks, or memory | `nodes/config.md` |
| Who Mike is, which machine (sound and plugin work: Macs only, never the F3A), where things live, the owl | `nodes/mike.md` |

The vault at `~/Documents/TheVoid` is the default place to look for anything Mike already
knows — check it before answering from scratch or searching the web.

Project rules live in that project's own `CLAUDE.md`. Don't look for them here or copy them here.
