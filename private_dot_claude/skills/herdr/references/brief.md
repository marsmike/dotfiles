# The brief

A worker sees only the brief and the files. It will faithfully build on a wrong premise, so check every
path, name and claim in the code before you write it down. If the base may be stale, fetch first.

Up to about ten lines go straight into `hc run`. Anything longer goes into a file, and the message is one
line: `Read <absolute path> and do what it says.` For another Mac:
`hc file write --on <machine> <new path> < <local file>`. It replaces an existing file, so use a fresh
name per task. Send nothing secret in either.

```text
Subject: <topic> | <task>

Goal: <the observable result, one or two sentences>
Context: <verified facts, decisions already made, what was ruled out; Mike's words quoted>
Read first: <paths>
Change only: <files or folders>. Everything else is a question, not a change.
Contract: <names, signatures, formats that must not change>
Done when: <exact commands that must pass, and the bar beyond "it runs">
Stop and report BLOCKED if: <premise wrong, scope has to grow, two failed attempts at the same check>
Commit: <on branch X | leave uncommitted>. Don't push, publish or message anyone else.
Report: <path>. First line DONE or BLOCKED. Then changes, checks with exit status, not checked,
created outside the worktree, surprises.
Reply once, with: hc send <machine>/<t> "<subject> | <result in one line> | <report path>"
```

Drop lines that don't apply. Templates already carry the general worker rules, so don't repeat them.

- **Write out the reply command.** A brief started with `hc run` has no `reach` field, so without it the
  worker finishes silently in its tab. From another Mac your address needs this Mac's machine name: check
  it there with `hc exec --on <machine> 'hc get <machine>/<t>'`.
- **Long task:** have the report updated after every step, so that a fresh worker can go on after a crash
  or a used-up limit. Use a new report name for every attempt.
- **Missing or empty input:** say that it is a reason to stop. Otherwise it gets filled in plausibly.
- **Goal, not steps.** Prescribe the method only where it matters.
- **Examples are examples.** Say so, or they get hard-coded.
- **For a review:** pin the commit range, name noise to ignore, and ask for blocking defects (wrong
  result, data loss, security, with a failing case) apart from advice. Don't hand over your own verdict. Reviewers other than
  `verifier` need the last line spelled out: `VERDICT APPROVE` or `VERDICT FIX`.
- **For an opinion:** give the question and sources, not your conclusion.
- **For several workers:** shared facts go into one file that all of them read, so they can't drift apart.
