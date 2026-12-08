// OpenCode -> Herdr (herdr-core / hc) status bridge.
//
// hc learns an agent's state only from OSC 7501 reports the program writes to
// its own terminal: ESC ] 7501 ; state=<s>:kind=<k>:app=<a>:msg=<base64> BEL
// (format taken from what Antigravity emits). OpenCode 2.x reports nothing, so
// without this it shows up in Herdr as a plain program with no status.
//
// OpenCode 2.x runs the agent in a background service; only the TUI process
// owns the terminal, so this is a TUI plugin (loaded via ../cli.json).
// It polls the TUI's session cache for the session on screen (plus its
// subagent sessions) and reports working / blocked / done / idle on change.
//
// Inert outside hc terminals (HC_TERMINAL_ID unset). Every API call is guarded:
// a broken plugin must never take OpenCode down with it.
// Reference: herdr 0.9.5's own `herdr integration install opencode` plugin
// (old socket-based herdr), whose v2 API usage this mirrors.

import fs from "node:fs";

const APP = "opencode";
const POLL_MS = 250;

function osc(fields) {
  const body = Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${k}=${k === "msg" ? Buffer.from(String(v)).toString("base64") : v}`)
    .join(":");
  return `\x1b]7501;${body}\x07`;
}

function setup(api) {
  if (!process.env.HC_TERMINAL_ID) return;

  let tty;
  try {
    tty = fs.openSync("/dev/tty", "w");
  } catch {
    return;
  }

  let last = "";
  let wasWorking = false;
  let failed = false;
  let disposed = false;

  const safe = (fn, fallback) => {
    try {
      return fn();
    } catch {
      return fallback;
    }
  };

  function root(id) {
    const seen = new Set();
    while (typeof id === "string" && !seen.has(id)) {
      seen.add(id);
      const s = safe(() => api.data.session.get(id));
      if (!s) return id;
      if (!s.parentID) return id;
      id = s.parentID;
    }
    return id;
  }

  function selected() {
    const route = safe(() => api.ui.router.current());
    return route?.type === "session" ? root(route.sessionID) : undefined;
  }

  function compute() {
    const sel = selected();
    if (!sel) return { state: "idle" };
    const family = safe(() => api.data.session.family(sel), []) ?? [];
    const members = [sel, ...family];

    for (const m of members) {
      const perms = safe(() => api.data.session.permission.list(m), []) ?? [];
      if (perms.length) return { state: "blocked", kind: "permission", msg: "Permission needed" };
      const forms = safe(() => api.data.session.form.list(m), []) ?? [];
      if (forms.length) return { state: "blocked", kind: "question", msg: "Question for you" };
    }

    const running = members.some((m) => safe(() => api.data.session.status(m)) === "running");
    if (running) {
      wasWorking = true;
      failed = false;
      return { state: "working" };
    }
    if (failed) return { state: "error", msg: "Turn failed" };
    if (wasWorking) return { state: "done" };
    return { state: "idle" };
  }

  function tick() {
    if (disposed) return;
    const next = compute();
    const seq = osc({ state: next.state, kind: next.kind, app: APP, msg: next.msg });
    if (seq === last) return;
    // A finished turn stays `done` until the next one starts; hc itself turns
    // done into idle once the person looks at the pane.
    if (next.state === "idle" && last.includes("state=done")) return;
    last = seq;
    safe(() => fs.writeSync(tty, seq));
  }

  const unsubscribe = safe(() =>
    api.data.listen(({ details: event }) => {
      if (event?.type === "session.execution.failed") failed = true;
      tick();
    }),
  );

  safe(() => fs.writeSync(tty, "\x1b]7501;?\x07"));
  tick();
  const poll = setInterval(tick, POLL_MS);
  poll.unref?.();

  return () => {
    disposed = true;
    clearInterval(poll);
    safe(() => unsubscribe?.());
    safe(() => fs.closeSync(tty));
  };
}

export default {
  id: "herdr-hc.opencode.status",
  setup,
};
