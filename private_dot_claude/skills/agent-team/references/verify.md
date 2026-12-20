# Accepting a result

Workers have reported success for work that was incomplete, out of scope or solved a different problem.
Check in this order and stop at the first failure:

1. **State.** `git rev-parse HEAD`, `git status` and `git diff <base>...<branch> --stat` on the worker's
   machine match the report. A file outside the brief is a finding. The report and every result file must
   be newer than the launch: a leftover from an earlier run looks just as finished.
2. **Diff.** Read it, not the summary. Look for weakened or skipped tests, deleted comments, hard-coded
   examples, leftover mocks and secrets.
3. **Goal.** Does it solve the problem in the brief, or an easier one?
4. **Checks.** Run them yourself on the integrated state, and the skipped ones if they are safe and in
   scope. For a bug fix, the new test must fail on the old code.
5. **Claims.** Spot-check cited lines and numbers. Check every "not found" directly.
6. **The real thing.** For an interface, a script or a config, use it once for real.

A new check tool counts only after it fails on known faulty versions. An author's own full scan proves little: today's readers passed theirs and
still had errors, so every one gets a fresh checker with its own means.

Checking gives no new permission. A step that writes to a device, spends money, deletes, publishes or
reaches a person still needs Mike's yes. Use a copy or a fake and report it as not checked live.

## When a second model must look

Use `verifier`, or another family if Neon wrote it, when the result is hard to undo, touches money, data
or security, changes many files, or when you are unsure. Always a fresh session that didn't write the code.
It ends with `VERDICT APPROVE` or `VERDICT FIX`. Judge its findings before passing them on: reviewers
also invent problems. Small, well-tested changes don't need one.

**Results are read-only before a checker starts.** On 20 Dec 2026 a checker's faulty awk line, run inside the finished dataset folder, overwrote 20 of
its files, although the brief said to change nothing. Take away write permission (`chmod -R a-w`), keep a copy of the small overview files elsewhere, and have
the checker work from its own folder.

## Rework

Send concrete findings to the same worker while its context is warm, otherwise to a fresh one with the
report path. **Two rounds at most.** If it still isn't right, fix it yourself or bring Mike the options.

## Stuck or lost

- Quiet but `working`: leave it. Compaction and long tests take minutes. The health check
  reports a stall, see step 5 of `SKILL.md`.
- "Stalled" with an unchanged screen: look at its processes first. High CPU means it is computing, so leave it, unless one long
  foreground calculation holds up everything else: then `hc interrupt` and have it run in the background with a log.
- Looping, or asking what the brief answers: `hc interrupt <t>`, one precise correction. If that fails,
  start a fresh worker with a better brief. The brief is the usual culprit.
- Exited: read its branch and report first. Work may be finished or half committed.
- Uncertain delivery: read the screen. Never send the same brief twice.

## Integrate

One branch at a time, then run the project's checks, then take the next. A conflict goes to the branch's author while its
context is warm: it merges the main line into its branch, keeps both sides and runs the tests. The controller alone merges,
pushes and publishes. Fix small things yourself instead of starting another round. Remove the
worktrees, branches and processes you and your workers created, on every Mac involved.

What surprised you goes to one place: a model or launch quirk into `workers.md`, a project trap into that
project's docs. Tell Mike what was verified, what wasn't, and which model did what when it matters.
