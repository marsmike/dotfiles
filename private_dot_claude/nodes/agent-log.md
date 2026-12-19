# Agent log: what any agent did on any machine

`~/AgentLog` is a private git repo, the shared log of every coding agent (Claude
Code, Codex, OpenCode, Pi, Gemini, agy) on every machine (mbair, mbp14, mbp16, f3a).
Every 15 minutes `agent-log sync` turns each agent's own session store into one digest per
session (requests typed, last reply, files edited) and pushes. Nothing to do for sessions.

- **Starting work, or asked "what did we do / where was I":** run `agent-log ctx`
  (last 7 days, all machines). Narrow with `--project X`, search words, `--days 30`, `--all`.
  It reads the log, not your machine, so it covers work done elsewhere.
- **Continuing work:** `agent-log resume` in the repo (or `agent-log resume <project>`).
- **Finished something that changes a machine, repo or plan:** `agent-log note "<outcome, where, what's left>"`.
- **Moving a live session to another machine:** `agent-log move <host>.home` (Claude; `--agent codex|pi`).
  Push first; it prints the resume command. Other agents: hand off instead.
- **Handing off:** push the branch, then `agent-log handoff --title "<title>" [--stream <tag>] < body.md`
  (body: goal, state, done, ruled out, next step with file:line). Every handoff goes here; a
  repo's `_handoff/` is copied in automatically but is not the place to look.
- **What agents hand each other** is kept here too: `tasks/<host>/` (briefs, reports, outcomes of Herdr workers) and
  `councils/<host>/` (the same question to several model families, with a summary). `agent-queue` writes both.
- A digest's `source:` is `host:path` of the raw transcript, which stays on that machine.
  Read it over ssh only when the digest isn't enough.

Only the host's own folders are written; never edit another host's files. Keys never go in
(the tool redacts and holds back key-shaped text). Durable knowledge still goes to TheVoid.
Layout and rules: the repo's own `AGENTS.md`.
