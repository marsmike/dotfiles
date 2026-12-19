// Pure logic for the OpenCode status line (see ./tui.tsx).
//
// No imports: everything here is plain data in, plain data out, so the module
// can be exercised directly on sample input (bun run statusline.test.ts) with
// no terminal, no OpenCode and no mocks.
//
// The token maths mirrors OpenCode 2.6.4 itself, so the figures this line
// shows agree with OpenCode's own prompt footer and sidebar "Context" block:
//
//   - context occupancy  = input + output + reasoning + cache.read + cache.write
//                          of the newest assistant step after the last completed
//                          compaction (packages/tui/src/util/session.ts)
//   - the compaction point comes from the server (window.compactionTrigger),
//                          which is inputWindow - round(window * buffer%) —
//                          749,732 for a 1,048,576-token window with the
//                          configured buffer of "28.5%"
//   - cache hit percent   = read / (input + read + write) with OpenCode's own
//                          rounding (packages/util/src/session-turn.ts)

export type Tone = "base" | "muted" | "good" | "warn" | "bad"

export interface Run {
  text: string
  tone: Tone
}

/** A metered usage limit, as OpenCode reports it for its Go/Console windows. */
export interface LimitMeter {
  /** Percent of the window used, 0..100 as reported. */
  percent: number
  /** Milliseconds until the window resets; omit when unknown. */
  untilReset?: number
  /** True when the limit is exhausted. */
  limited?: boolean
}

/** Everything the status line can show, already resolved and rounded. */
export interface Figures {
  /** Model display name. */
  model?: string
  /** Reasoning-effort variant, when the model exposes one. */
  effort?: string
  /** Working directory as displayed (home abbreviated), and its basename. */
  folder?: string
  folderShort?: string
  /** Current git branch. */
  branch?: string
  /** Context occupancy of the newest measured assistant step, in tokens. */
  contextUsed?: number
  /** The point where automatic compaction fires, in tokens. */
  contextTrigger?: number
  /** Session-cumulative token counts. */
  sessionInput?: number
  sessionOutput?: number
  /** Session cache hit percent, OpenCode rounding. */
  cacheHit?: number
  /** OpenCode Go 5-hour / weekly windows, when the location is signed in. */
  fiveHour?: LimitMeter
  weekly?: LimitMeter
  /** Rendered first while the prompt is in shell mode ("esc exit shell mode"). */
  shellHint?: string
}

/** tokens of one assistant step as OpenCode records them. */
export interface TokenUsage {
  input?: number
  output?: number
  reasoning?: number
  cache?: { read?: number; write?: number }
}

/** The assistant step whose tokens fill the window now — OpenCode's own rule. */
export function lastAssistantWithUsage(
  messages: ReadonlyArray<{ type?: string; tokens?: TokenUsage }> | undefined,
  boundary?: string,
): TokenUsage | undefined {
  if (!messages) return undefined
  const boundaryIndex = boundary ? messages.findIndex((message) => (message as { id?: string }).id === boundary) : -1
  if (boundary && boundaryIndex === -1) return undefined
  const end = boundaryIndex === -1 ? messages.length : boundaryIndex
  const compactionIndex = messages.findLastIndex(
    (message, index) => message.type === "compaction" && (message as { status?: string }).status === "completed" && index < end,
  )
  let found: TokenUsage | undefined
  messages.forEach((message, index) => {
    if (message.type === "assistant" && message.tokens !== undefined && index > compactionIndex && index < end)
      found = message.tokens
  })
  return found
}

/** Context occupancy of a step: everything the window now holds. */
export function contextTokens(tokens: TokenUsage | undefined): number {
  if (!tokens) return 0
  return (
    Math.max(0, tokens.input ?? 0) +
    Math.max(0, tokens.output ?? 0) +
    Math.max(0, tokens.reasoning ?? 0) +
    Math.max(0, tokens.cache?.read ?? 0) +
    Math.max(0, tokens.cache?.write ?? 0)
  )
}

/** Cache hit percent, OpenCode's own rounding: 99.9 stays 99.9, 100 stays 100. */
export function cacheHitPercent(tokens: TokenUsage | undefined): number | undefined {
  if (!tokens?.cache) return undefined
  const read = Math.max(0, tokens.cache.read ?? 0)
  const write = Math.max(0, tokens.cache.write ?? 0)
  const input = Math.max(0, tokens.input ?? 0)
  const prompt = input + read + write
  if (prompt <= 0) return undefined
  const raw = (read / prompt) * 100
  if (raw >= 99 && raw < 100) return Math.floor(raw * 10) / 10
  return Math.round(raw)
}

/** Percent of the compaction point; 100 means "compacts on the next request". */
export function contextPercent(used: number, trigger: number | undefined): number | undefined {
  if (!trigger || trigger <= 0) return undefined
  return Math.round((used / trigger) * 100)
}

/** 999 → "999", 45,200 → "45.2k", 749,732 → "749.7k", 1,048,576 → "1m". */
export function fmtTokens(value: number): string {
  if (!Number.isFinite(value)) return "?"
  const abs = Math.abs(value)
  if (abs < 1_000) return String(Math.round(value))
  if (abs < 1_000_000) {
    const k = Math.round((value / 1_000) * 10) / 10
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`
  }
  const m = Math.round((value / 1_000_000) * 100) / 100
  return `${m % 1 === 0 ? m.toFixed(0) : m.toFixed(2)}m`
}

/** Milliseconds until reset as "45m", "1h12m", "2d4h". */
export function fmtUntil(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return ""
  const totalMinutes = Math.floor(ms / 60_000)
  const days = Math.floor(totalMinutes / 1_440)
  const hours = Math.floor((totalMinutes % 1_440) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return hours > 0 ? `${days}d${hours}h` : `${days}d`
  if (hours > 0) return minutes > 0 ? `${hours}h${minutes}m` : `${hours}h`
  return `${minutes}m`
}

/** Degrades the line when the row is narrow: higher levels drop more.
 *  Drop order: limit reset times, limits, cache hit, full folder path, the
 *  compaction point, effort, folder, session tokens, branch — so every brief
 *  item stays on screen at 120 columns and the line never lies about order. */
export interface Level {
  /** Show the time until each limit resets. */
  limitResets: boolean
  /** Show the 5-hour and weekly windows at all. */
  limits: boolean
  /** Show the compaction point next to the used tokens ("ctx 12k/750k"). */
  trigger: boolean
  /** Show the session cache hit percent. */
  hit: boolean
  /** Show the full folder path; false means the basename only. */
  folderFull: boolean
  /** Show the effort variant. */
  effort: boolean
  /** Show the folder at all. */
  folder: boolean
  /** Show session input and output tokens. */
  inOut: boolean
  /** Show the git branch. */
  branch: boolean
}

export const LEVELS: Level[] = [
  { limitResets: true, limits: true, trigger: true, hit: true, folderFull: true, effort: true, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: true, trigger: true, hit: true, folderFull: true, effort: true, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: true, hit: true, folderFull: true, effort: true, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: true, hit: false, folderFull: true, effort: true, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: true, hit: false, folderFull: false, effort: true, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: false, hit: false, folderFull: false, effort: true, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: false, hit: false, folderFull: false, effort: false, folder: true, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: false, hit: false, folderFull: false, effort: false, folder: false, inOut: true, branch: true },
  { limitResets: false, limits: false, trigger: false, hit: false, folderFull: false, effort: false, folder: false, inOut: false, branch: true },
  { limitResets: false, limits: false, trigger: false, hit: false, folderFull: false, effort: false, folder: false, inOut: false, branch: false },
]

const SEP = " · "

const run = (text: string, tone: Tone): Run => ({ text, tone })

/** One segment: adjacent runs with no separator between them. */
type Segment = Run[]

/** The line at one degradation level: segments joined by muted separators. */
export function composeLine(figures: Figures, level = 0): Run[] {
  const lv = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level))]
  const segments: Segment[] = []

  if (figures.shellHint) segments.push([run(figures.shellHint, "muted")])
  if (figures.model) segments.push([run(figures.model, "base")])

  if (lv.effort && figures.effort) segments.push([run(`effort ${figures.effort}`, "muted")])

  if (lv.folder && figures.folder) {
    const path = lv.folderFull ? figures.folder : figures.folderShort ?? figures.folder
    segments.push([run(path, "muted")])
  }
  if (lv.branch && figures.branch) segments.push([run(`⎇ ${figures.branch}`, "base")])

  if (figures.contextUsed !== undefined) {
    const value =
      figures.contextTrigger !== undefined && lv.trigger
        ? `${fmtTokens(figures.contextUsed)}/${fmtTokens(figures.contextTrigger)}`
        : fmtTokens(figures.contextUsed)
    const segment: Segment = [run("ctx ", "muted"), run(value, "base")]
    const percent = contextPercent(figures.contextUsed, figures.contextTrigger)
    if (percent !== undefined) segment.push(run(` ${percent}%`, percent >= 90 ? "bad" : percent >= 75 ? "warn" : "good"))
    segments.push(segment)
  }

  if (lv.inOut && figures.sessionInput !== undefined && figures.sessionOutput !== undefined) {
    segments.push([run(`in ${fmtTokens(figures.sessionInput)}`, "muted"), run(` out ${fmtTokens(figures.sessionOutput)}`, "muted")])
  }
  if (lv.hit && figures.cacheHit !== undefined) {
    segments.push([run(`hit ${figures.cacheHit}%`, figures.cacheHit >= 80 ? "good" : figures.cacheHit >= 50 ? "warn" : "bad")])
  }

  for (const [meter, label] of [
    [lv.limits ? figures.fiveHour : undefined, "5h"],
    [lv.limits ? figures.weekly : undefined, "week"],
  ] as const) {
    if (!meter) continue
    const segment: Segment = [run(`${label} ${Math.round(meter.percent)}%`, meter.limited ? "bad" : "base")]
    if (lv.limitResets && meter.untilReset !== undefined && meter.untilReset > 0)
      segment.push(run(` (${fmtUntil(meter.untilReset)})`, "muted"))
    segments.push(segment)
  }

  // Join the segments with muted separators, keeping each run's own tone.
  const joined: Run[] = []
  for (const [index, segment] of segments.entries()) {
    if (index > 0) joined.push(run(SEP, "muted"))
    joined.push(...segment)
  }
  return joined
}

/** Display width of a run list. The line is ASCII plus "·" and "⎇", all narrow. */
export function lineWidth(runs: ReadonlyArray<Run>): number {
  return runs.reduce((total, each) => total + each.text.length, 0)
}

/** The line as plain text, colours stripped. */
export function lineText(runs: ReadonlyArray<Run>): string {
  return runs.map((each) => each.text).join("")
}

/** The least-degraded level that fits the given width; never wider than level 0. */
export function fitLine(figures: Figures, width: number): { runs: Run[]; level: number } {
  const room = Math.max(16, width)
  for (let level = 0; level < LEVELS.length; level++) {
    const runs = composeLine(figures, level)
    if (lineWidth(runs) <= room) return { runs, level }
  }
  return { runs: composeLine(figures, LEVELS.length - 1), level: LEVELS.length - 1 }
}
