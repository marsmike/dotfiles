# Parallel agents in Herdr

Start with the Herdr skill at `~/.agents/skills/herdr/SKILL.md` and the relevant bundled manuals.
Use `hc templates` to check worker launchers. Preserve the requested model and verification steps.

Claude Code on Opus is the default controller. It keeps the plan, hands out the parts, and integrates.
It delegates on its own when a task has two or more independent parts, or when a result needs a
second model's view. Small or tightly coupled work it does itself.

## Route work before launching

One controller checks prior results, defines acceptance tests and chooses independent scopes.
Use only the workers the current task needs. Respect the user's caps across all active tasks,
including remote tabs. With Mike's six-plus-six limit, use at most six workers here and up to
six more on `mbp16.home`. A worker receiving a brief reports to its controller and does not
create another team. Keep sound and plugin work on Macs.

| Assignment | Template | Runs |
|---|---|---|
| Default: implementation, tests, data extraction, measurements | `pi-worker` | Pi, `(ollama) deepseek-v4.1-flash:1214-cloud` |
| Complex implementation, design, debugging | `opus-worker` | Claude Code, Opus 5.5 (`cco`) |
| Complex work from another model family; review of finished work | `antigravity` | Antigravity, Gemini 4 Neon High (`ag`) |
| Independent opinion, complex topics, disputed results | `astra-worker` | Codex, GPT-6.3 Astra High |
| Extra read-only security review | `second-opinion` | OpenCode, Kimi K3 |
| Permitted sensitive work, including authorized decryption | `pi-worker` only | Only the pinned Pi route. Keep keys, plaintext and sensitive material out of cloud prompts, tool output and reports. Use local processing with redacted evidence. |

Reviewer and author should be different models: Neon or Astra reviews what Opus or Pi wrote.
Fable (`ccf`) has no default worker role.

Machines: prefer the other Macs and keep the controller's responsive. From `mbp14`, use `mbp16.home`
first and `mbair.home` for lighter work. Work that needs the controller Mac's plugins, devices or uncommitted files stays here.

The launcher does not confer permission. If the required provider, release or account is
unavailable, leave that worker idle and report the blocker. Verify the actual model and provider
in the live footer. A shortcut or a tab name alone is insufficient.

## Prepare one baseline

Before writing to a Git repo, use a dedicated task worktree (`EnterWorktree` or `git worktree add`).
Skip this for read-only work. Use separate worktrees for independent source edits. Workers reading
one frozen tree can use disjoint ignored scratch directories with one report each. Keep domain work
in its project, never under `~/Private`.

For multiple machines, check both working trees and record the full starting commit and input
hashes. If a local commit is ahead, use a Git bundle or another authorized transfer to a dedicated
remote worktree. Check `git rev-parse HEAD`, the file manifest and tool versions on both machines
before assigning work. Never reset a dirty tree, overwrite another session or assume the other
machine's main branch has local commits.

## Start fresh and verify

1. Inspect `hc ls --table` and `herdr-app ls`. Choose the controller's actual local space or
   the intended remote space. Check for duplicate assignments.
2. Launch one fresh visible tab per assignment, with the template and the brief in one command.
   The template waits until the agent is ready and then sends the brief.

```sh
hc run --bg --name "$role" --label "herdr.space=$space" --cwd "$worktree" pi-worker "$brief"
hc run --bg --on mbp16.home --name "$role" --label "herdr.space=$remote_space" --cwd "$remote_worktree" opus-worker "$brief"
```

A remote template, path and space ID are the ones on that Mac. In `herdr-app ls` a remote space
shows as `machine/sp…`: pass only the `sp…` part. Use the fully qualified address the launch
returns for everything after. Require `first_message.sent: true`. If it is false, read the screen,
clear the dialog and send the brief once. Dismiss update notes and recaps. A trust or
sign-in question is Mike's: ask, or decline for the session. Read which option is highlighted
before pressing enter. Always pass `--cwd` with a project folder, because agents ask for trust in
the home folder every time. Verify the model with
`hc read "$worker" | tail -6`. Name the tab with `herdr-app do tab.rename --id "$tab" --name "$name"`.
For an agent without a template, start it directly. Codex always needs `--no-daemon`.

3. For a reused Pi tab, send `hc keys "$worker" / n e w enter` and verify fresh context and
   the exact pinned tag. Keep the same session for follow-ups to the same task.
4. For a launch without a template, use `hc wait "$worker"` for readiness. Check the live prompt for a trust dialog or draft. Send one short brief with `hc send "$worker" "$brief"`. Treat Herdr addresses as mailboxes.
   No external email is involved.

```text
To: worker address
Subject: dataset | check timing
Use the frozen inputs. Verify all pairs. Write only out/timing/ including report.md.
Reply once with result or blocker and the path.

Re: dataset | DONE | All pairs checked | out/timing/report.md
Re: dataset | BLOCKED | Missing manifest | out/timing/report.md
```

## Despawn when done

Close a worker as soon as its result is checked and no follow-up is planned:
`hc kill "$worker"; hc rm "$worker"`. Its report and the agent's own transcript stay on disk.
Keep one standing by only for a follow-up you expect within minutes. After a long pause its prompt
cache has expired and the next message pays for the whole context again, so start a fresh worker
with the report path instead. Before ending a task, check `hc ls --table` and close every worker you
started. Never close one that is working, blocked on Mike, or not yours.

## Supervise and integrate

Wait with `hc wait "$worker"` or `hc wait --children all`, once per tool call. End the call to
receive messages. Do not poll or sleep. Give Claude Code several minutes or longer for substantial work.
Do other useful work in the meantime. A quiet terminal or client wait timeout is not a failure.
Check `hc get "$worker"` and the assigned artifacts before intervening. Avoid routine pings,
repeated briefs and transcript dumps. Read the relevant report section and check its evidence.

Collect remote reports by exact path. Verify transferred hashes, compare alternatives on the
same inputs, inspect diffs, and run project tests. The controller integrates and verifies one
revision. When syncing the result, fast-forward only the intended clean branches and compare
the final commit and artifact hashes on both machines. Report any divergence. Leave unrelated
services and tabs alone.

## Never commit what this session did not author

Unfamiliar entries in `git status` belong to another agent that is probably still working.
Leave them, say they're there, and **stage explicit paths — `git add -A` and `commit -a` are
unsafe here.** Never guess at their origin in a commit message; a wrong provenance note is far
harder to undo than an uncommitted file, especially once pushed.

## Gotchas

- **`worktree.baseRef` defaults to `fresh`**, so a new worktree branches from `origin/<default>`
  and will *not* contain local unpushed commits. Check `git log origin/main..main` first when the
  task builds on unpushed work.
- **`claude -w` puts worktrees at `.claude/worktrees/` inside the repo** — different placement
  from `EnterWorktree`. Stale ones accumulate there; `git worktree list` occasionally.
- **Stateful MCP servers are shared across worktrees.** One holding a per-directory index
  reintroduces the collision the worktree removed.
- `node_modules` is not shared; each worktree needs its own install.
- Keep the team small when workloads compete for memory. Three or four concurrent builds can saturate 8 GB.

## Merging back

`git diff <base>..<branch>` first, checking for scope creep in files adjacent to the task — that
is the common failure, not the task itself. One branch at a time. `ExitWorktree` with `keep` if
the work outlives the session, `remove` once merged.
