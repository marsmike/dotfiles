---
name: herdr
description: Use for Herdr terminals, visible tabs, worker supervision, remote Macs, hc messages and waits, and reporting from an assigned worker. Also use when Mike wants to see or type into a terminal.
---

# Herdr

Read the installed manual for the operation before using Herdr in this session. These commands
print the live Agent Skills bundled with the installed releases. Read them again after an update.

- `~/.local/bin/herdr-core --skill` (also `hc --skill`) covers programs, delegation, messages,
  waits, file transfer and remote machines. Use `hc` for terminal operations.
- `~/.local/bin/herdr-app --skill` covers the desktop window, spaces, tabs, panes and focus.
  Read both when launching a visible worker.
- Use the paths above. The Homebrew `herdr` multiplexer controls a different server.

## If you received a brief

Stay inside the assigned scope. Keep evidence in the designated report. When done or blocked,
reply once to the explicit return address in the brief or its `reach` field. Verify with
`hc get <address>` that the destination is a live agent first. The envelope's `from` and the
parent can point to an exited shell. Never send to either on that evidence alone. If the
return address is missing or stale, finish with the result and report path in your own tab.
`$HC_TERMINAL_ID` is your local ID. Never reply to yourself or guess an address.
Do not start more agents or close the controller's terminal.

## If you are coordinating

Follow `~/.claude/nodes/parallel-agents.md` for roles, machines and isolation. Inspect `hc templates` first.
Start each worker from its role template with the brief in the same `hc run --bg` and an explicit name.
Check `first_message.sent` in the result.
For visible work check `herdr-app ls` and match the actual space's machine. Label a hidden worker
with `hc label <address> herdr.space=<unprefixed-space-id>` without launching a duplicate. Focus
only on request. Verify the terminal in the app, the live provider and model, and a fresh context.
Before briefing, check your own `hc get "$HC_TERMINAL_ID"`. If it is stale and you cannot
verify a live return address, request a final reply in the worker tab and collect it after
`hc wait`. Wait for readiness before `hc send`. Check ambiguous delivery before retrying.
A remote tab may be visible only in the controller's window. Check `herdr-app ls` there.

Use `hc wait <address>` or `hc wait --children all`. One wait per tool call. End the call after
each wait so messages can arrive. Never poll or use sleep to wait. A timeout is a check-in.
Use `hc get` for status and `hc read` for the relevant result. Slow commands belong in background
terminals. For interactive input, let Mike type in a visible tab and use `hc wait <address> --output <marker>`.
Never request a password in chat.

Remote addresses are machine-qualified. Use `hc exec --on <machine>` for short commands and
`hc file` for remote files. Match remote paths to that machine. Children normally end with the
parent. Use `--outlive-parent` only for intentionally persistent services. Despawn your own workers
as soon as their result is checked (`hc kill`, then `hc rm`), and never anyone else's. Never
restart unrelated sessions or stop a user's server.
