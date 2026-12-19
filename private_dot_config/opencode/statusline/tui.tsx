/** @jsxImportSource @opentui/solid */
// OpenCode status line for Mike — the bottom row of the TUI (the "app" slot),
// where a status line belongs, replacing the built-in prompt-footer usage row
// (disabled in cli.json with "-opencode.prompt.footer").
//
//   GLM 5.3 (cloud) · effort high · ~/Developer/repo · ⎇ branch · ctx 262k/750k 35%
//   · in 45.2k out 12.3k hit 91% · 5h 32% (1h12m) week 71% (2d4h)
//
// Order and rules come from the 2026-12 status-line brief: model and effort,
// folder and git branch, context against the point where automatic compaction
// really fires (100% = "compacts now", not "window full"), session tokens with
// cache hit rate, and the 5-hour/weekly limits when OpenCode exposes them.
// Everything is read from OpenCode itself; nothing is estimated silently, and
// a value OpenCode does not expose is left out:
//
//   - effort: shown only when the model catalog carries variants — the custom
//     Ollama cloud models in opencode.json define none, so no effort appears;
//   - limits: OpenCode's 5-hour/weekly windows exist only for OpenCode Go /
//     Console accounts (client.experimental.usage.limits); with Ollama cloud
//     the location is not signed in, the answer is null, and the segments stay
//     hidden — they return on their own if Mike ever signs in.
//
// Folder and branch: OpenCode's own composer footer shows the working
// directory and branch while a session is idle (and on the home prompt), and
// swaps them for the spinner while it runs. This line therefore carries folder
// and branch only while a session is running — the two never duplicate each
// other and one of them is always on screen.
//
// Disabling the built-in prompt footer also removes its shell-mode hint, so
// this plugin puts that exact hint back into the prompt footer while shell
// mode is on. The built-in's busy counts ("3 subagents · 1 shell") and its
// cost figure are not re-implemented: running shells and subagents stay
// visible in the composer tabs, and Ollama cloud models report no cost.
//
// Cost: figures come from the TUI's in-process data stores and repaint
// reactively — no network call per redraw. Only two things are fetched, both
// cached: the session's context-usage snapshot (for the exact compaction
// trigger; keyed by model, one fetch per model) and the usage limits (at most
// every five minutes). The git branch comes from the host's VCS registry,
// synced at most every five seconds per directory. Every access is guarded;
// a segment that fails hides instead of taking the row down, and a broken
// plugin must never take OpenCode with it.
//
// Set OPENCODE_STATUSLINE_DEBUG=<file> to append one JSON line per repaint
// with the figures and the raw values behind them (verification aid; writes
// nothing otherwise and never touches credentials).

import fs from "node:fs"
import { Plugin } from "@opencode/plugin/tui"
import { For, Show, createEffect, createMemo, createSignal, on, type Component } from "solid-js"
import * as Line from "./lib.ts"

/** Token usage as OpenCode records it on a session or message. */
interface TokenUsage {
  input?: number
  output?: number
  reasoning?: number
  cache?: { read?: number; write?: number }
}

/** The bits of the host data the line reads, kept structural to stay guarded. */
type AnyRecord = Record<string, any>

const basename = (path: string) => path.replace(/\/+$/, "").split("/").at(-1) ?? path

export default Plugin.define({
  id: "mike.statusline",
  setup(context) {
    const safe = <Value>(fn: () => Value, fallback: Value): Value => {
      try {
        return fn()
      } catch {
        return fallback
      }
    }

    /** Repaint signal for values that arrive from the two cached fetches. */
    const [version, setVersion] = createSignal(0, { equals: false })
    const bump = () => setVersion((value) => value + 1)

    const defaultLocation = () => context.location ?? safe(() => context.data.location.default(), undefined)
    const openSessionID = () => {
      const route = safe(() => context.ui.router.current(), undefined)
      return route?.type === "session" ? route.sessionID : undefined
    }

    // ---------------------------------------------------------------- model
    const modelSynced = safe(() => {
      void context.data.location.model.sync(defaultLocation()).catch(() => undefined)
      return true
    }, false)

    // ------------------------------------------------- compaction trigger
    // One fetch per model: the trigger depends only on the model's window and
    // the merged compaction.buffer config, both server-side. Keyed by model so
    // a session switch or a second session never refetches.
    const triggers = new Map<string, { trigger?: number; at: number }>()
    const triggerInFlight = new Set<string>()

    const scheduleTriggerFetch = (sessionID: string, key: string) => {
      const known = triggers.get(key)
      if (triggerInFlight.has(key) || known?.trigger || (known && Date.now() - known.at < 60_000)) return
      triggerInFlight.add(key)
      safe(() => {
        void context.client.experimental.session
          .contextUsage({ sessionID })
          .then((info: AnyRecord | undefined) => {
            const trigger = info?.window?.compactionTrigger
            triggers.set(key, {
              trigger: typeof trigger === "number" && trigger > 0 ? trigger : undefined,
              at: Date.now(),
            })
            bump()
          })
          .catch(() => {
            // Unknown for now; retried on a later repaint after a minute.
            triggers.set(key, { trigger: undefined, at: Date.now() })
          })
          .finally(() => triggerInFlight.delete(key))
      })
    }

    // ------------------------------------------------------------- limits
    // OpenCode Go / Console windows. Null when the location is not signed in
    // (Ollama cloud); refreshed at most every five minutes.
    const limits = { data: null as AnyRecord | null | undefined, at: 0, busy: false }
    const fetchLimits = () => {
      const fresh = limits.at > 0 && Date.now() - limits.at < 5 * 60_000
      if (fresh || limits.busy) return
      const directory = defaultLocation()?.directory
      if (!directory) return
      limits.busy = true
      safe(() => {
        void context.client.experimental.usage
          .limits({ location: { directory } })
          .then((out: AnyRecord | undefined) => {
            limits.data = out?.data ?? null
          })
          .catch(() => {
            limits.data = null
          })
          .finally(() => {
            limits.at = Date.now()
            limits.busy = false
            bump()
          })
      })
    }

    // ---------------------------------------------------------------- vcs
    const vcsLast = new Map<string, number>()
    const syncVcs = (directory: string | undefined) => {
      if (!directory) return
      const now = Date.now()
      if (now - (vcsLast.get(directory) ?? 0) < 5_000) return
      vcsLast.set(directory, now)
      safe(() => void context.data.location.vcs.sync({ directory }).catch(() => undefined))
    }

    // -------------------------------------------------------------- debug
    const debugPath = process.env.OPENCODE_STATUSLINE_DEBUG
    let debugLast = 0
    const debugDump = (payload: AnyRecord) => {
      if (!debugPath) return
      const now = Date.now()
      if (now - debugLast < 1_000) return
      debugLast = now
      try {
        fs.appendFileSync(debugPath, `${JSON.stringify({ t: now, ...payload })}\n`)
      } catch {
        // Never let the debug aid break the line.
      }
    }

    // ------------------------------------------------------------ figures
    const computeFigures = (sessionID: string | undefined): Line.Figures & { directory?: string } => {
      const figures: Line.Figures & { directory?: string } = {}
      const session = sessionID ? safe(() => context.data.session.get(sessionID), undefined) : undefined
      const status = sessionID ? safe(() => context.data.session.status(sessionID), "idle") : "idle"
      const location = session?.location ?? defaultLocation()
      const directory = location?.directory
      if (directory) figures.directory = directory

      // 1 — model and effort, from the prompt's selection or the session.
      const selected = safe(() => context.ui.model.current(), undefined)
      const ref = selected?.providerID
        ? { providerID: selected.providerID, id: selected.modelID, variant: selected.variant }
        : session?.model
      const models = location ? safe(() => context.data.location.model.list(location), undefined) : undefined
      const info = ref ? models?.find((each) => each.providerID === ref.providerID && each.id === ref.id) : undefined
      if (ref) {
        figures.model = (info?.name as string | undefined) ?? `${ref.providerID}/${ref.id}`
        const variants = (info?.variants as AnyRecord[] | undefined) ?? []
        if (variants.length > 0) figures.effort = ref.variant ?? (info?.experimental?.defaultVariant as string | undefined) ?? "default"
      }

      // 2 — folder and git branch, only while the host footer shows the
      // spinner instead of them (see the header comment).
      if (sessionID && status === "running" && directory) {
        figures.folder = safe(() => context.ui.format.path(directory), directory)
        figures.folderShort = basename(directory)
        const branch = safe(() => context.data.location.vcs.info(location)?.branch.current, undefined)
        if (typeof branch === "string" && branch.length > 0) figures.branch = branch
      }

      // 3 — context occupancy against the compaction point.
      if (sessionID) {
        const messages = safe(() => context.data.session.message.list(sessionID), undefined)
        const boundary = session?.revert?.messageID as string | undefined
        const tokens = Line.lastAssistantWithUsage(messages as AnyRecord[] | undefined, boundary) as Line.TokenUsage | undefined
        const used = Line.contextTokens(tokens)
        if (used > 0) {
          figures.contextUsed = used
          if (ref) {
            const key = `${ref.providerID}/${ref.id}`
            const cached = triggers.get(key)
            if (cached?.trigger) figures.contextTrigger = cached.trigger
            else scheduleTriggerFetch(sessionID, key)
          }
        }

        // 4 — session-cumulative tokens and cache hit rate.
        const totals = session?.tokens as TokenUsage | undefined
        if (totals) {
          // All input, cached included, as in the other agents' status lines.
          figures.sessionInput = (totals.input ?? 0) + (totals.cache?.read ?? 0) + (totals.cache?.write ?? 0)
          figures.sessionOutput = totals.output
          const hit = Line.cacheHitPercent(totals)
          if (hit !== undefined && ((totals.cache?.read ?? 0) > 0 || (totals.cache?.write ?? 0) > 0)) figures.cacheHit = hit
        }
      }

      // 5 — usage limits, when the location is signed in to OpenCode Go/Console.
      const go = limits.data?.go as AnyRecord | undefined
      if (go) {
        const now = Date.now()
        for (const [meter, name] of [
          [go.rolling, "fiveHour"],
          [go.weekly, "weekly"],
        ] as const) {
          if (!meter || typeof meter.percent !== "number") continue
          figures[name] = {
            percent: meter.percent,
            untilReset: typeof meter.resetsAt === "number" ? meter.resetsAt - now : undefined,
            limited: meter.limited === true,
          }
        }
      }

      if (debugPath)
        debugDump({
          sessionID,
          status,
          directory,
          figures,
          raw: {
            modelRef: ref,
            variantList: safe(() => context.ui.model.variant.list(), undefined),
            lastTokens: safe(() => {
              const list = sessionID ? context.data.session.message.list(sessionID) : undefined
              return Line.lastAssistantWithUsage(list as AnyRecord[] | undefined, session?.revert?.messageID as string | undefined)
            }, undefined),
            sessionTokens: session?.tokens,
            sessionCost: session?.cost,
            triggerCache: Object.fromEntries(triggers),
            usageLimits: limits.data,
            modelsSynced: modelSynced,
          },
        })

      return figures
    }

    // ------------------------------------------------------------- repaint
    const stops: Array<() => void> = []
    safe(() => {
      syncVcs(defaultLocation()?.directory)
      fetchLimits()
      const refresh = setInterval(fetchLimits, 10 * 60_000)
      refresh.unref?.()
      stops.push(() => clearInterval(refresh))
      // A finished turn may have moved the branch or the spend.
      stops.push(
        context.data.on("session.execution.succeeded", (event: AnyRecord) => {
          const finished = safe(() => context.data.session.get(event?.data?.sessionID)?.location?.directory, undefined)
          syncVcs(finished ?? defaultLocation()?.directory)
          fetchLimits()
        }),
      )
      // A new model needs its compaction trigger.
      stops.push(
        context.data.on("session.model.selected", () => {
          bump()
          const sessionID = openSessionID()
          const selected = safe(() => context.ui.model.current(), undefined)
          if (sessionID && selected?.providerID) scheduleTriggerFetch(sessionID, `${selected.providerID}/${selected.modelID}`)
        }),
      )
    })

    const tone = (name: Line.Tone) =>
      safe(() => {
        const theme = context.theme
        switch (name) {
          case "base":
            return theme.text.base
          case "good":
            return theme.text.feedback.success.base
          case "warn":
            return theme.text.feedback.warning.base
          case "bad":
            return theme.text.feedback.error.base
          default:
            return theme.text.muted
        }
      }, undefined)

    // ----------------------------------------------------------- component
    const StatusLine: Component = () => {
      const [fitted, setFitted] = createSignal<number>()
      const figures = createMemo(() => {
        version()
        return computeFigures(openSessionID())
      })
      // Keep the host's VCS registry warm for whatever directory is on screen.
      createEffect(
        on(
          () => figures().directory,
          (directory) => syncVcs(directory),
          { defer: true },
        ),
      )
      const runs = createMemo(() => {
        const width = fitted() ?? safe(() => context.renderer.width, 120)
        return Line.fitLine(figures(), Math.max(16, width - 4)).runs
      })
      return (
        <Show when={runs().length > 0}>
          <box
            width="100%"
            height={1}
            flexShrink={0}
            paddingLeft={2}
            paddingRight={2}
            onSizeChange={function (this: { width: number }) {
              const width = this.width
              // Deferred: the handler runs inside layout, and writing the
              // signal directly would re-enter the render that caused it.
              queueMicrotask(() => setFitted(width))
            }}
          >
            <text wrapMode="none" truncate fg={tone("muted")}>
              <For each={runs()}>{(each) => <span style={{ fg: tone(each.tone) }}>{each.text}</span>}</For>
            </text>
          </box>
        </Show>
      )
    }

    // The shell-mode hint the disabled built-in footer used to show, back in
    // its exact place and wording, only while shell mode is on.
    const ShellHint: Component<{ mode: "normal" | "shell" }> = (props) => (
      <Show when={props.mode === "shell"}>
        <text wrapMode="none" flexShrink={0} fg={tone("base")}>
          esc <span style={{ fg: tone("muted") }}>{(safe(() => context.renderer.width, 120) ?? 120) < 44 ? "shell" : "exit shell mode"}</span>
        </text>
      </Show>
    )

    const stopApp = safe(() => context.ui.slot({ append: "app", render: () => <StatusLine /> }))
    if (stopApp) stops.push(stopApp)
    const stopHint = safe(() =>
      context.ui.slot({
        append: "prompt.footer",
        render: (input) => <ShellHint mode={input.mode} />,
      }),
    )
    if (stopHint) stops.push(stopHint)

    return () => {
      for (const stop of stops) safe(() => stop(), undefined)
    }
  },
})
