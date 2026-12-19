# Workers

## Roles

| Assignment | Template | Runs |
|---|---|---|
| Default: implementation, tests, data extraction, measurements | `pi-worker` | Pi, `(ollama) deepseek-v4.1-flash:1214-cloud` |
| Complex implementation, design, debugging | `opus-worker` | Claude Code, Opus 5.5 (`cco`) |
| Complex work from another model family | `antigravity` | Antigravity, Gemini 4 Neon High (`ag`) |
| Try to disprove finished work | `verifier` | Antigravity, Gemini 4 Neon High |
| Independent opinion, complex topics, disputed results | `astra-worker` | Codex, GPT-6.3 Astra High (`cx`) |
| Security review, deliberate second opinion (read-only, expensive) | `second-opinion` | OpenCode, Kimi K3.1 Pro (`oc`) |
| Permitted sensitive work, including authorized decryption. Every encrypted part of Mike's own files goes to a Pi worker that decrypts it (Mike, 19 Dec 2026), started with `--private` | `pi-worker` only, also for the check | Only the pinned Pi route. Keep keys, plaintext and sensitive material out of cloud prompts, tool output and reports. Process locally and report redacted evidence. |

Author and reviewer are different model families: Neon or Astra checks Opus and Pi, Astra or Kimi checks
Neon, Neon or Opus checks Astra. Fable (`ccf`) has no worker role. `hc templates` lists what is installed.

A launcher gives no permission. If the required provider, release or account is missing, leave that
part undone and report it. Never substitute another model for a pinned one.

**Machines:** prefer `f3a.home` (Ubuntu 26.04, 24 threads, 128 GB, always on) for code, tests, data and
documents. Then `mbp16.home`, and `mbair.home` for lighter work. Sound, plugin, macOS and NAS work (`/Volumes`)
runs on Macs only. Work that needs this machine's devices or uncommitted files stays here.
Never start a worker, agent or other program on `gw` (Mike, 19 Dec 2026), `agent-queue` refuses it. Single network
checks with `hc exec --on gw` are fine. Ask Mike before changing anything there.
As many workers as there are independent partitions, spread over the three hosts that don't steer. At most **four open agents
per machine** (Mike, 19 Dec 2026: six overloaded them), idle ones included. `agent-queue` refuses a fifth; `--more` only when Mike asks for it. Keep the
next briefs ready and start one when a place is free. Look at the load too: above the number of cores, start nothing new there. Every brief with a long scan names a limit for
processes (a quarter of the cores, `nice -n 10`, and `OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2` for tests and numpy: one test run takes ten cores without): twelve shards of one worker once blocked a whole Mac. One plugin worker per Mac, and one writer per worktree.

**Long runs:** `caffeine on` keeps a Mac awake, `caffeine off` ends it, `caffeine status` tells. `f3a.home` never sleeps,
leave it on there. For another Mac:
`hc exec --on <machine> 'caffeine on'`. Switch it off afterwards only if it was off before.

## Subagents

Every worker may use its own, and should for anything that would fill its context. They read, search, research
and run tests. The worker itself writes. `scout` (find and read) and `tester` (run and summarise) are set up
through chezmoi for Pi, Codex and Antigravity.

| Agent | Its subagents run on |
|---|---|
| Claude Code | `scout` on Haiku, `researcher`, and others it lists |
| Codex | `scout`, `tester` on GPT-6 Luna |
| Antigravity | `scout`, `tester` on the `flash` tier. Mike wants Gemini Helium. Helium works as a main model (`agy --model gemini-helium-high`), but for subagents agy 1.6.1 takes only tiers, and `flash` still runs Hydrogen according to its own records (19 Dec 2026). A model name in the file makes the agent disappear. |
| Pi | `scout`, `tester` on the same pinned DeepSeek. So sensitive work stays on the permitted route. |
| OpenCode | `explore`, `general` on DeepSeek, which saves Kimi tokens |

## Limits

Run `agent-limits` before starting more than one worker, or any long one. It shows what each plan has
used and how old the figure is.

- Above 85 % of a week: only short, important work, unless the reset is hours away.
- Above 95 %: use the other family for the same role and say so.
- An old or unknown figure is not a free one. Start the worker and read its footer.
- Limits never override the sensitive-work rule or the author/reviewer split.

## What to watch for

From published field reports and our own runs, 19 Dec 2026. Check again when a model changes, and
correct a line when our own work shows otherwise.

**DeepSeek V4.1 Flash (Pi).** Fast, 1M context, good at bounded work. Give it exact paths, one goal and a
runnable check. It tends to probe in many tiny steps: ask for batched reads and a short report.
Check every "not found" or "doesn't exist" yourself. Multi-file code counts only with passing tests.

**Opus 5.5 (Claude Code).** Strong on ambiguity, design and reviews with `file:line`. The same model as
the usual controller, so it doesn't count as an independent review. Default effort is medium; for a
hard problem start `cco --effort high`.

**Gemini 4 Neon (Antigravity).** Clean structure, large context, few invented findings. Look for leftover
mocks or test branches in production code, compatibility shims nobody asked for, and loose seams
between modules. Give it one scoped task per session.

**GPT-6.3 Astra (Codex).** Deep, quiet reviews and hard engineering. It follows the text literally: state
the bar, or it stops at a minimal version. When stuck it may solve an easier problem and report
success, so compare the result with the goal. Ask it to argue with the premise.

**Kimi K3.1 Pro (OpenCode).** High quality and very expensive (Mike, 19 Dec 2026). Take it for security
reviews and for a second opinion that is worth the money, not for routine checks or tests, and never start
it without a task. Give it a narrow scope and the exact files. Use it for findings, not edits.

## Launch quirks

- **Codex:** always through a template or alias, because without `--no-daemon` its commands run outside
  `hc`. A recap, update or hook dialog can swallow the brief. Check `hc get` first: while it is
  `working`, leave the overlay alone, because `esc` also cancels the running turn. Otherwise `esc`, then
  the resend rule in `SKILL.md`.
- **Antigravity:** reports `blocked (auth)` for a few seconds while it signs in.
- **Pi:** fresh context in a reused tab: `hc keys <t> / n e w enter`.
- **Ollama (Pi, OpenCode):** cloud models only, never a local one (Mike, 19 Dec 2026). "Unauthorized" means that Mac needs `ollama signin`; "unavailable" means the
  model needs `ollama pull`. The sign-in is Mike's.
