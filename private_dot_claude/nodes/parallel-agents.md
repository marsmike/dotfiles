# Parallel agents: worktrees, baselines, merging

How to choose, brief, launch, wait for and check workers is in our `agent-team` skill
(`~/.agents/skills/agent-team/SKILL.md` and its `references/`). This page is about the code they share.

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

## Bring results together

Collect remote work by exact path or `git fetch ssh://<machine>/<repo path> <branch>`, and compare hashes.
Integrate on one machine, verify that one revision, push, then fast-forward only the intended clean
branches on the others and compare the commit. Report any divergence. Remove the worktrees and
branches of the task on every Mac.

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
