---
name: agent-team
description: Mike's own rules for working with a team of coding agents - who does what, on which machine, how work is briefed, tracked with agent-queue, checked and closed, and the agent council. Use when a task has legwork or independent parts to hand over, when a result needs another model's review or opinion, when delegating to Pi, Codex, Antigravity, OpenCode or Claude workers here, on another Mac or on f3a, when you received a brief from another agent, and before working with hc, herdr-app or a terminal Mike wants to see or type into.
---

# Agent team

These are our own rules (Mike, 19 Dec 2026). How Herdr itself works is in its official manuals, which come with the
programs and match the installed version. Read them before the first use in a session, don't copy them in here, and
where a command differs, the manual is right:

- `~/.local/bin/hc --skill`: programs, workers, messages, waits, files, remote machines.
- `~/.local/bin/herdr-app --skill`: the window, spaces, tabs, panes, focus. Needed for visible workers.

The Homebrew `herdr` multiplexer is a different server. Don't use it. A skill named `herdr` would be the official one,
never ours.

## If you received a brief

- Do only the brief. Use your own subagents freely for reading, searching, research and long test runs, and
  do the writing yourself. Don't start Herdr workers or close the controller's terminal.
- If its premise is wrong or the real goal can't be met, stop and report BLOCKED with what you tried.
  Never solve an easier problem instead, and never weaken a test or a check to pass it.
- Put evidence in the report file: what changed, each check with its command and exit status, what you
  did **not** check, and anything you created outside the worktree.
- Talk to your controller only with `agent-queue check|ask|report`, as the brief shows. Never type into its
  terminal: a line that arrives in the middle of its work can derail it. If the brief gives no such
  command, finish with the result and report path in your own tab.

## If you are coordinating

**Stay free. Never be the bottleneck** (Mike, 19 Dec 2026: "You see what happens if you do the work: We are stalling. In
the future always distribute the work to the other 3 hosts and spawn agents as needed. And partition the work.")

- Your own chat plans, writes briefs, checks, merges and talks to Mike. It runs nothing that takes longer than about a minute:
  no exports, no full test suites, no scans of a NAS or a library, no ssh loops. Such a run is a task with its own worker, also when it
  is your own check: give the check script to a fresh worker who didn't write the code.
- Cut the work into **partitions** before you start: by format, synth, folder, module or range of files, each with its own input list,
  output folder, worktree and branch. Fix the shared interface first, then start all partitions that don't need each other.
- Spread them over the three other hosts and keep all of them busy: `f3a.home` (24 threads, data, code, statistics), `mbp16.home`, `mbp14.home`
  (plugins, macOS, NAS). Copy inputs to f3a when the work needs no plugin. The steering Mac runs no workers.
- As soon as a worker is done, check its result shortly and start the next partition on that host. Have the next two briefs ready.
- Long jobs are written so they can be split and resumed: a list of inputs, shards, one result file per shard, progress in a file.

### 1. Choose the vehicle

| Vehicle | Take it when |
|---|---|
| **Yourself** | It fits this turn, is tightly coupled, or is a design decision. A brief plus a check costs more than a small edit. Keep planning, design, checking and merging. |
| **Subagent** inside your own session | The first choice whenever you need only a conclusion: reading many files, a search, research, a long test run. No brief file, no messages, no cleanup. It is invisible to Mike, shares your plan's quota and ends with you. |
| **Worker in a tab** (`hc`) | Legwork goes to a Pi worker by default: implementation to a fixed design, tests, measurements, data, documents. They are fast and cheap, and you keep your head free (Mike, 19 Dec 2026). Also for another model, another Mac, or something Mike may want to watch. As many as there are independent partitions, at most four open agents per machine. |
| **Workers as panes in one tab** | Two or three workers that Mike wants to see side by side. |
| **Agent council** | Rare and expensive, only with Mike's yes: which direction should a project take? Every model family answers independently. [references/council.md](references/council.md) |
| **Hidden `hc` terminal** | Builds, tests, servers. It shows under its parent in the agents list. |

Subagents for reading, one writer per piece of work. A fresh subagent is a useful check on your own work, but
for an independent opinion take another model family.

### 2. Split

- **Look for what already exists before you split** (19 Dec 2026: three times the answer lay in earlier notes, our own older projects or the vendor's files, and workers had
  puzzled for hours). 20 minutes, by subagents in parallel: our repositories and AgentLog, private notes on every machine, installed files, the web. Ask Mike what he remembers.
  Give each worker its part of the finds with the exact path.
- One owner per file. Workers that run at the same time get disjoint files and their own worktree
  (`~/.claude/nodes/parallel-agents.md`). If two parts need the same file, run them one after the other.
- Decide shared interfaces and open design questions yourself, before anyone starts. Change a shared rule together with its tool and its test.
  Before sending a brief, check that its paths and branches exist and that it contradicts no other rule.
- Give one worker the whole piece and let it use subagents, rather than cutting it up for several. Each extra
  worker costs a brief, messages, a check and a merge, and agents that share a code base get in each
  other's way (Mike, 19 Dec 2026; CooperBench, arXiv 2601.13295). Several at once whenever the parts are
  independent and touch different files. Otherwise one after the other.

### 3. Choose the worker and write the brief

Read [references/workers.md](references/workers.md) for roles, limits and what to watch for per model.
Read [references/brief.md](references/brief.md) before the first brief of a task.

### 4. Launch

Before a long task or the first worker on another machine: `ready-check f3a mbp16 --repo <name>` (seconds, no
tokens; without names it checks this machine). `--fix` repairs what is safe. Don't start on one that is NOT READY.

```sh
agent-queue start pi-worker --on mbp16.home --cwd "$worktree" --subject "<topic> | <task>" brief.md
```

It stores the task, starts the worker, waits until the worker has really read the brief and checks the
model on its screen. Leave out `--on` for this Mac. Don't start workers with a bare `hc run`: nothing would track them.

- An announcement or a slow first screen that swallowed the first line is handled by the tool. NOT PICKED UP means another
  dialog is in the way. Clear it and follow the line it prints. Sending blindly does the work twice.
- Mike sees every worker: it gets its own tab, named after the subject, in the space you work in. On another machine
  workers get a space for themselves, `<project> agents`: made when needed, closed with the last worker, never one of
  Mike's. The sidebar lists it under its machine with state and last message. So write the subject for Mike, short, in plain
  words and with the distinguishing word first. `--space <id>` from `herdr-app ls` chooses another space,
  without the `machine/` prefix. `--hidden` only for something nobody needs to see.
- **Names:** your own space carries the name of its project or topic, not of a machine or a number (Mike, 19 Dec 2026). If it
  doesn't when you start coordinating: `agent-queue space "<project or topic>"`.
- **Panes:** start the first worker as above, take its tab `id` from `herdr-app ls`, and add
  `--tab <id>` to the others. They join as split panes and the focus stays where it is.
  Showing a *hidden* worker takes the focus, so only on request.
- Always pass `--cwd` with a project folder: agents ask for trust in the home folder every time.
- `~/Developer` is trusted for every agent on every Mac (Mike, 19 Dec 2026), set through chezmoi. If an
  agent still asks there, run `chezmoi apply` on that Mac and start it again. For any other folder a
  trust question is Mike's, and so is every sign-in. Never grant it: work under `~/Developer`, decline
  for this session where the agent offers that (Pi does), or ask. Read which option is highlighted
  before pressing enter. Update notes, recaps and warnings you may close with `esc`, but only while no
  turn is running: `esc` cancels it.
- A model WARNING: check the footer with `hc read`. A tab or template name proves nothing. For sensitive
  work put only "Wait, change nothing, ask for the task" in the brief, check the model, then `agent-queue send` the task.

### 5. Wait and talk

`agent-queue wait` covers workers on every Mac. It returns when one reports, asks, stops without a report, hits a
dialog or disappears, and after 20 minutes as a check-in. In Claude Code run it with `run_in_background`: you
can go on working and get its result between two steps. Elsewhere run it in the foreground with a `--timeout` your
shell allows. Keep one running while tasks are open. Nobody types into your chat, so without it you learn nothing.

- `agent-queue send <id> "..."` answers a question or corrects the course. A busy worker isn't interrupted: it reads
  the message at its next check, at the latest before it can report. An idle one is woken.
- A message reopens a delivered task. Don't send a worker that has finished a mere "more follows later": it has nothing to do, stops, and the
  monitor reports "stopped without a report" (20 Dec 2026). Write when the work is there.
- Change the plan? Tell the worker or close its task yourself, so it doesn't build on old instructions.
- Never use `hc send` to a working agent. If it must stop now: `hc interrupt <worker>`, then `agent-queue send`.
- A message that changes the work and stays unread for 10 minutes: `hc interrupt`, then `agent-queue send`. The queue watches every worker's memory: at 80 %
  it tells the worker to save and hand over, at 93 % it ends your `wait` with a problem, and `agent-queue list` shows it from 60 %. Have the successor's
  brief ready then, and split a worker that has collected several jobs.
- Never poll or sleep. A quiet worker is usually thinking or compacting.

**Health.** `wait`, and every two minutes a background job on each Mac, look at all open tasks: dialog or error,
stopped without a report, screen unchanged for 15 minutes, brief or message not read, worker or Mac gone, controller gone.
A problem ends your `wait` and shows red in Mike's sidebar. `agent-queue health` checks at once. On a problem look at the screen
(`hc read`) first. Stalled: `hc interrupt` it and ask where it stands, or close the task and start a fresh worker with the report.

### 6. Verify, integrate, despawn

Read [references/verify.md](references/verify.md) before accepting a result. A report is a claim.
Reported is not accepted. After your check: `agent-queue close <id> accepted`, or `rejected|cancelled|handed-off --note
"<why>"`. It despawns the worker. Rework goes to the same worker with `send` while its cache is warm, after a
long pause to a fresh one with the report.
Before closing, look at two things: `agent-queue list` says `worker done`, not `worker working`, and `git status` in its worktree is empty. `delivered` alone can
mean that it has gone on with the next message (19 Dec 2026: a worker was closed in the middle of an urgent fix). Check cleanups it reports, too.
Before you finish, `agent-queue list` shows none of your tasks. Never close a worker you didn't start, and
never restart the core or the app.

**Every lesson is saved the same hour** (Mike, 19 Dec 2026, four times that evening). When something went wrong or surprised you, ask at once: which rule, which test, which
default of a tool would have prevented it? The strongest one wins: tool before test before rule. Memory that filled up was six times a message and then a feature of the queue.

**Learn while the work runs** (Mike, 19 Dec 2026: the skills are "constantly updated during your learning process. And the agents profit from it"; and: "always update the agent skill and the
preset processing skill to record our learning and improve over time"). Work isn't finished until its lesson is recorded.
Every report ends with `Learned:`, at most three lines. You add what you learned yourself the same hour, small things without waiting for a round.
In a job with many similar parts, one worker is the skill keeper. After about every four closed tasks, and at the end, it gets a round:

1. It reads new reports, check reports, questions and session logs, and updates the project's own skill for that kind of work: what worked, what
   cost time, which error a checker found and the test that would have caught it. Every rule points to its observation, disproved rules go.
2. What concerns teamwork itself (briefs, hosts, checks, the queue) it proposes to the controller, who puts it into this skill the same day.
3. The controller merges the skill at once and sends every running worker the two or three new lessons that help it now, with `agent-queue send`.
   A mistake that comes back after a message becomes a default, a limit or a test in the tool. On 19 Dec 2026 the request for two threads per test run
   was not read and blocked f3a for minutes; the same limit in the project's test setup reached everybody. The limit of four agents is in `agent-queue` for that reason.
4. Every new brief names the skill, and every checker tests against it. The next round looks whether the lesson really helped.

**After a crash, a compact or a new session:** read the project's handover first, stop surplus `agent-queue wait` runs until one is left, then look at
load, memory and unread messages of every worker. Workers go on without you. `agent-queue list` shows what is open, `show <id>` the
brief, reports and messages, `take <id>` makes it yours. Take only tasks whose controller is gone.

**Files.** What passes between agents is kept in `~/AgentLog`, not in `/tmp` or a repository: `tasks/<host>/` gets brief,
reports and outcome when you close a task, `councils/<host>/` a council. For sensitive work pass `start --private`:
then AgentLog gets nothing of it.

## Mike's terminal

Ask before changing focus. For input such as a login, open a visible tab, let Mike type and wait with
`hc wait <t> --output <marker>`. It sees only output printed after the wait began, so check the result
itself afterwards. Never ask for a password in chat.
