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
- Every agent, controller or worker, uses its own subagents without being asked for reading, searching, research and long test runs, and does the writing itself.
- When you steer, give legwork to Pi workers by default, without being asked (a worker never starts workers): implementation to a fixed design, tests, measurements, data, documents. They are fast and cheap. Plan, design, check and merge yourself, and never become the bottleneck: nothing that runs longer than about a minute happens in your own chat. Cut the work into partitions, spread them over the three other hosts and spawn as many workers as there are independent parts, each in a visible tab with its own files. `f3a.home` (Ubuntu, always on, no plugins) takes data and code, the Macs take sound, plugins and macOS.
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
