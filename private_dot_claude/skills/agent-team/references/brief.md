# The brief

A worker sees only the brief and the files. It will faithfully build on a wrong premise, so check every
path, name and claim in the code before you write it down. If the base may be stale, fetch first.

Write it to a file and hand that to `agent-queue start`. The worker fetches it itself, from any Mac, and the
commands for checking, asking and reporting are added by the tool. Put nothing secret in it.

```text
Goal: <the observable result, one or two sentences>
Context: <verified facts, decisions already made, what was ruled out; Mike's words quoted>
Read first: <paths>
Change only: <files or folders>. Everything else is a question, not a change.
Contract: <names, signatures, formats that must not change>
Done when: <exact commands that must pass, and the bar beyond "it runs">
Research: <what to look up online first, known leads; the worker looks for solutions itself>
Stop and report BLOCKED if: <premise wrong, scope has to grow, or still stuck after online research and three different approaches>
Stopped by memory, time or load: report PARTLY with what is done and what remains, never DONE. Say what you did not look at.
Commit: <on branch X | leave uncommitted>. Don't push, publish or message anyone else.
Report: <path>. First line DONE or BLOCKED. Last `Learned:`, at most three lines: what cost time, what worked, which rule or skill line was wrong or missing.
Between them changes, checks with exit status, not checked,
created outside the worktree, surprises.
```

Drop lines that don't apply. Templates already carry the general worker rules, so don't repeat them.

- **Big files stay on disk** (Mike, 19 Dec 2026: "prevent loading too much into the context and better analyze on disk using scripts or apps"). Name the files with
  their size and what to count, not "read X". `peek FILE` shows the structure; rg, jq, sqlite3 and short scripts answer questions; at most 40 lines come
  back. Pi cuts longer results by itself and keeps them in `~/.cache/pi-output` (extension `small-output.ts`). The same goes for your own chat.
- **Long task:** name save points: notes and scripts in the output folder from the first finding, a commit at each stage, a module file as soon as
  it reads one input. Notes complete at 60 % memory, hand over at 80 %: a fresh worker goes on from the notes, or from the session log when there are none. Use a new report name for every attempt.
- **Missing or empty input:** say that it is a reason to stop. Otherwise it gets filled in plausibly.
- **Goal, not steps.** Prescribe the method only where it matters.
- **No searches over whole disks** (20 Dec 2026: five workers lost 20 to 80 minutes each, most in one night). Name the list or index that holds the
  places. A worker that shows 'Working' for long may be waiting for a hung command: look at the age of its processes, `hc interrupt`, then `send`.
- **Let them research and be creative** (Mike, 19 Dec 2026: "instruct the agents itself to research and find solutions
  creatively"). The worker templates say so, Pi has `web_search` and `web_fetch` too. Name the open problem and the leads you know, not the
  solution. Don't end a brief with "stop after two attempts".
- **Examples are examples.** Say so, or they get hard-coded.
- **For a review:** pin the commit range, name noise to ignore, and ask for blocking defects (wrong
  result, data loss, security, with a failing case) apart from advice. Don't hand over your own verdict. Reviewers other than
  `verifier` need the last line spelled out: `VERDICT APPROVE` or `VERDICT FIX`.
- **A review with one point that has to wait:** ask for the finished points as PARTLY at once. On 20 Dec 2026 a checker held finished
  findings back for ten minutes because of one open point, while the repairs could have started.
- **For an opinion:** give the question and sources, not your conclusion.
- **For several workers:** shared facts go into one file that all of them read, so they can't drift apart.
