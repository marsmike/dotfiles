# Agent council

Several model families answer the same open question, independently and read-only. You compare, check and
summarise. Mike decides. First used on 19 Dec 2026 for the direction of Music Lab.

**Only with Mike's yes.** It is expensive: up to five agents with their subagents, Kimi among them. Mike (19 Dec 2026): "only
needed in special situations like now, when I need to know in which direction we should drive the project". Start one
when he asks for it. Otherwise offer it in one sentence, at most once per decision, and go on without it.

**Not** for a question that a test, a measurement or the code can answer, for reviewing finished work (`verifier`), for
choosing between two designs (one second opinion does that), or to confirm what you already plan. Before offering one,
look in `~/AgentLog/councils/` whether the question has been answered.

## Run it

1. **Write the question** in a file: the decision that is open, what Mike wants to know, what to read (repository,
   paths, history), what must stay untouched. Keep your own opinion, earlier answers and hints out of it.
   Name a source for what really happened (verdicts, usage, results), not only plans and documents.
2. `agent-queue council "<title>" question.md --mike-said-yes --cwd ~/Developer/<project>`. The common rules and the report
   format are added by the tool. `--members pi,codex,opus` takes fewer. Run `agent-limits` first: a family above
   95 % of its week stays out, and the summary says so.
3. `agent-queue wait` in the background until all have reported. Don't show one member another's answer.
4. **Check the claims** that carry the result in the source yourself, at least every number you pass on.
5. **Write `summary.md`** into the council's folder, then `agent-queue close` every task.

## Read it

- All members read the same files, so agreement can be a shared blind spot and is no proof. Ask what none of them
  could see or check, and which document they all lean on.
- The single different answer is often the most useful one. Say who holds it and why.
- A claim with a commit, line or record counts. A confident tone doesn't.
- Your own opinion comes last and is marked as yours.

## summary.md

```text
# <title>
Asked: <date, members with model and machine, who is missing and why>
## Answer            <two or three sentences>
## All agree         <with the evidence you checked>
## They differ       <point, who, why>
## Nobody could check
## Proposal          <the next step, how to tell that it worked>
## Decision          <Mike's words and date, or "open">
```

Tell Mike the short version in plain words, with the decision he has to make. When he decides, add it under
Decision. Durable knowledge from it goes to the project's documents, not here.

**Files:** `~/AgentLog/councils/<host>/<date-time>-<title>/` holds `question.md`, one file per member (`pi.md`,
`codex.md`, ...) and `summary.md`. Every machine gets them with the next `agent-log sync`.
