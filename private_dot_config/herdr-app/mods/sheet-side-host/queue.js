// Tasks of `agent-queue` (~/.local/bin/agent-queue), which puts them as labels on each worker's terminal:
// aq.task, aq.subject, aq.state, aq.note. This file draws them, names the worker's tab after its task and
// announces reports, questions and problems. Nothing here talks to the agents.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, notify, run, setBadge, spaces, terminals } from "herdr";

const STATES = {
  starting: { text: "starting", color: "dim" },
  working: { text: null, color: "working" },
  question: { text: "asks", color: "accent", say: "asks", level: "info" },
  delivered: { text: "report", color: "done", say: "is done", level: "success" },
  blocked: { text: "blocked", color: "blocked", say: "is blocked", level: "warning" },
  problem: { text: "problem", color: "blocked", say: "has a problem", level: "error" },
};

export function taskOf(terminal) {
  const l = terminal?.labels;
  if (!l?.["aq.task"]) return null;
  const state = STATES[l["aq.state"]] ?? STATES.working;
  return { id: l["aq.task"], subject: l["aq.subject"] || l["aq.task"], state: l["aq.state"], note: l["aq.note"] || "", ...state };
}

// A worker that vanished has no terminal left to show it on, so its controller's terminal carries aq.alert.
export function alertOf(terminal) {
  const note = terminal?.labels?.["aq.alert"];
  return note ? { id: `alert ${terminal.address}`, subject: null, note, state: "problem", ...STATES.problem, text: "worker gone" } : null;
}

export function chip(t, task) {
  if (!task?.text) return null;
  const color = t[task.color] ?? t.dim;
  return h_flex().h(17).px(6).flex_none().items_center().rounded(5).bg(color + "26").text_color(color)
    .text_size(10.5).font_semibold().child(task.text);
}

export class QueueWatch {
  constructor() {
    this.seen = null;       // task id -> state and note; null until the first look, which announces nothing
    this.named = new Set();
    this.badge = null;
  }

  look() {
    const live = terminals().filter(k => k.state === "live").map(k => [k, taskOf(k)]).filter(([, task]) => task);
    const alerts = terminals().filter(k => k.state === "live").map(k => [k, alertOf(k)]).filter(([, alert]) => alert);
    const now = new Map([...live, ...alerts].map(([k, task]) => [task.id, `${task.state} ${task.note}`]));
    if (this.seen) {
      const placed = new Set(agents().map(a => a.address));
      for (const [k, task] of [...live, ...alerts]) {
        if (!task.say || this.seen.get(task.id) === now.get(task.id)) continue;
        notify({ title: task.subject ? `${k.name || k.address} ${task.say}: ${task.subject}` : "A worker has vanished", body: task.note || undefined, level: task.level,
          timeout: task.state === "problem" ? 20000 : 8000,
          action: { name: placed.has(k.address) ? "pane.focus" : "terminal.peek", args: { terminal: k.address } } });
      }
    }
    this.seen = now;

    const problems = live.filter(([, task]) => task.state === "problem" || task.state === "blocked").length + alerts.length;
    const badge = problems ? String(problems) : null;
    if (badge !== this.badge) setBadge(this.badge = badge);

    // A worker's own tab is named once. After that the name is the person's.
    const subjects = new Map(live.map(([k, task]) => [k.address, task]));
    const tabs = new Map(spaces().flatMap(s => s.tabs).map(tab => [tab.id, tab]));
    for (const a of agents()) {
      const task = subjects.get(a.address);
      const tab = task && tabs.get(a.tab);
      if (!tab || tab.named || this.named.has(task.id) || agents().filter(b => b.tab === a.tab).length > 1) continue;
      this.named.add(task.id);
      run("tab.rename", { id: tab.id, name: task.subject.slice(0, 40) });
    }
  }
}
