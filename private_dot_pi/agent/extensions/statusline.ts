/**
 * Pi status line: model/effort, folder/branch, context vs compaction point,
 * session tokens/cache hit, and provider usage limits.
 *
 * Values come from Pi itself (ctx.model, ctx.thinkingLevel, ctx.getContextUsage(),
 * ctx.sessionManager entries, effective compaction settings) and, for Ollama
 * limits, from the signed-in Ollama daemon's /api/balance endpoint, cached for
 * 60 seconds. Nothing is estimated and no credentials are read or logged for
 * the local daemon. Failures hide the affected segment quietly.
 */
import { homedir } from "node:os";
import { basename, resolve } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

type Color = "accent" | "success" | "warning" | "error" | "muted" | "dim" | "text";

export interface Colorizer {
	fg(color: Color, text: string): string;
}

const PLAIN: Colorizer = { fg: (_color, text) => text };
const SEP = " | ";
const LIMIT_REFRESH_MS = 60_000;

export interface SessionTokenStats {
	input: number;
	output: number;
	hitRate?: number;
}

export interface ContextInfo {
	tokens: number | null;
	limit: number;
	percent: number | null;
}

export interface WindowLimit {
	used: number;
	resetsAt?: string;
}

export type LimitInfo =
	| { kind: "windows"; session?: WindowLimit; weekly?: WindowLimit }
	| { kind: "credit"; used: number; resetsAt?: string };

export interface StatusData {
	model?: string;
	effort?: string;
	folder?: string;
	branch?: string | null;
	context?: ContextInfo;
	tokens?: SessionTokenStats;
	limits?: LimitInfo;
	now?: number;
}

function finite(value: unknown): value is number {
	return typeof value === "number" && Number.isFinite(value);
}

export function formatTokens(count: number): string {
	if (!Number.isFinite(count) || count <= 0) return "0";
	if (count < 1000) return Math.round(count).toString();
	if (count < 10000) return `${(count / 1000).toFixed(1)}k`;
	if (count < 1000000) return `${Math.round(count / 1000)}k`;
	if (count < 10000000) return `${(count / 1000000).toFixed(1)}M`;
	return `${Math.round(count / 1000000)}M`;
}

/** Floor so a displayed 100% is only reachable at the real threshold. */
export function formatPercent(value: number, decimals = 1): string {
	const factor = 10 ** decimals;
	const floored = Math.floor(Math.max(0, value) * factor) / factor;
	const text = decimals > 0 && floored % 1 !== 0 ? floored.toFixed(decimals) : `${Math.round(floored)}`;
	return `${text}%`;
}

export function formatRemaining(resetsAt: string | undefined, now: number): string | undefined {
	if (!resetsAt) return undefined;
	const end = Date.parse(resetsAt);
	if (!Number.isFinite(end)) return undefined;
	const seconds = Math.max(0, Math.floor((end - now) / 1000));
	if (seconds < 60) return seconds > 0 ? `${seconds}s` : "now";
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return minutes % 60 ? `${hours}h${minutes % 60}m` : `${hours}h`;
	const days = Math.floor(hours / 24);
	return hours % 24 ? `${days}d${hours % 24}h` : `${days}d`;
}

function shortenModel(id: string): string {
	const colon = id.lastIndexOf(":");
	return colon > 0 ? id.slice(0, colon) : id;
}

function shortenEffort(level: string): string {
	if (level === "minimal") return "min";
	if (level === "medium") return "med";
	return level;
}

function formatFolder(cwd: string | undefined): string | undefined {
	if (!cwd) return undefined;
	try {
		const home = resolve(process.env.HOME || homedir());
		const dir = resolve(cwd);
		if (dir === home) return "~";
		const name = basename(dir);
		return name || dir;
	} catch {
		return undefined;
	}
}

export function compactionLimit(settings: any, model: { provider?: string; id?: string; contextWindow?: number }): number | undefined {
	if (!finite(model.contextWindow) || model.contextWindow <= 0) return undefined;
	const compaction = settings?.compaction;
	const key = model.provider && model.id ? `${model.provider}/${model.id}` : undefined;
	const override = key ? compaction?.modelOverrides?.[key]?.reserveTokens : undefined;
	const ordinary = compaction?.reserveTokens;
	const reserve = finite(override) ? override : finite(ordinary) ? ordinary : 16384;
	const limit = model.contextWindow - reserve;
	return limit > 0 ? limit : undefined;
}

export function summarizeEntries(entries: readonly any[]): SessionTokenStats {
	let input = 0;
	let output = 0;
	let cacheRead = 0;
	let cacheWrite = 0;
	const add = (usage: any) => {
		if (!usage || typeof usage !== "object") return;
		if (finite(usage.input)) input += usage.input;
		if (finite(usage.output)) output += usage.output;
		if (finite(usage.cacheRead)) cacheRead += usage.cacheRead;
		if (finite(usage.cacheWrite)) cacheWrite += usage.cacheWrite;
	};
	for (const entry of entries) {
		if (!entry || typeof entry !== "object") continue;
		if (entry.type === "usage") add(entry.usage);
		else if (entry.type === "message") {
			const message = entry.message;
			if (!message) continue;
			if (message.role === "assistant") add(message.usage);
			else if (message.role === "toolResult") add(message.usage);
		} else if ((entry.type === "branch_summary" || entry.type === "compaction") && entry.usage) {
			add(entry.usage);
		}
	}
	const prompt = input + cacheRead + cacheWrite;
	const stats: SessionTokenStats = { input: prompt, output };
	if (prompt > 0 && (cacheRead > 0 || cacheWrite > 0)) {
		stats.hitRate = (cacheRead / prompt) * 100;
	}
	return stats;
}

export function parseBalance(data: any): LimitInfo | null {
	const included = data?.included;
	if (!included || typeof included !== "object") return null;
	const sessionRaw = included.session && typeof included.session === "object" ? included.session : undefined;
	const weeklyRaw = included.weekly && typeof included.weekly === "object" ? included.weekly : undefined;
	if (sessionRaw || weeklyRaw) {
		const window = (raw: any): WindowLimit | undefined => {
			if (!raw || typeof raw !== "object") return undefined;
			const remaining = finite(raw.remaining_percent) ? raw.remaining_percent : undefined;
			if (remaining === undefined) return undefined;
			const used = Math.max(0, Math.min(100, 100 - remaining));
			const resetsAt = typeof raw.resets_at === "string" ? raw.resets_at : undefined;
			return { used, resetsAt };
		};
		const session = window(sessionRaw);
		const weekly = window(weeklyRaw);
		if (session || weekly) return { kind: "windows", session, weekly };
	}
	const allowance = finite(included.allowance_usd) ? included.allowance_usd : undefined;
	const balance = finite(included.balance_usd) ? included.balance_usd : undefined;
	if (allowance !== undefined && allowance > 0 && balance !== undefined) {
		const used = Math.max(0, Math.min(100, ((allowance - balance) / allowance) * 100));
		const resetsAt = typeof included.period?.until === "string" ? included.period.until : undefined;
		return { kind: "credit", used, resetsAt };
	}
	return null;
}

interface Piece {
	text: string;
	color: Color;
}

function buildParts(data: StatusData, tier: number, now: number): Piece[] {
	const parts: Piece[] = [];
	const fullModel = tier === 0;
	const shortEffort = tier >= 4;
	const ctxDecimals = tier >= 5 ? 0 : 1;
	const limitDecimals = tier >= 3 ? 0 : 1;
	const tokenDecimals = tier >= 1 ? 0 : 1;
	const spacedLoc = tier < 2;

	if (data.model) {
		const model = fullModel ? data.model : shortenModel(data.model);
		const effort = data.effort ? (shortEffort ? shortenEffort(data.effort) : data.effort) : undefined;
		parts.push({ text: effort ? `${model} ${effort}` : model, color: "accent" });
	}

	if (data.folder) {
		const branch = data.branch || undefined;
		const location = branch
			? spacedLoc
				? `${data.folder} ⎇ ${branch}`
				: `${data.folder}⎇${branch}`
			: data.folder;
		parts.push({ text: location, color: "muted" });
	}

	if (data.context) {
		const { tokens, limit, percent } = data.context;
		const tokenText = tokens === null ? "?" : formatTokens(tokens);
		const pct = percent === null ? "" : ` ${formatPercent(percent, ctxDecimals)}`;
		parts.push({
			text: `ctx ${tokenText}/${formatTokens(limit)}${pct}`,
			color: percent !== null && percent >= 100 ? "error" : percent !== null && percent >= 85 ? "warning" : "text",
		});
	}

	if (data.tokens) {
		const { input, output, hitRate } = data.tokens;
		let text = `in ${formatTokens(input)} out ${formatTokens(output)}`;
		if (hitRate !== undefined) text += ` hit ${formatPercent(hitRate, tokenDecimals)}`;
		parts.push({ text, color: "text" });
	}

	if (data.limits) {
		const limits = data.limits;
		if (limits.kind === "windows") {
			const pieces: string[] = [];
			const addWindow = (label: string, window: WindowLimit | undefined) => {
				if (!window) return;
				const remaining = formatRemaining(window.resetsAt, now);
				pieces.push(`${label} ${formatPercent(window.used, limitDecimals)}${remaining ? ` ${remaining}` : ""}`);
			};
			addWindow("5h", limits.session);
			addWindow("wk", limits.weekly);
			if (pieces.length) {
				const worst = Math.max(limits.session?.used ?? 0, limits.weekly?.used ?? 0);
				parts.push({ text: pieces.join(" "), color: worst >= 90 ? "error" : worst >= 75 ? "warning" : "text" });
			}
		} else {
			const remaining = formatRemaining(limits.resetsAt, now);
			parts.push({
				text: `mo ${formatPercent(limits.used, limitDecimals)}${remaining ? ` ${remaining}` : ""}`,
				color: limits.used >= 90 ? "error" : limits.used >= 75 ? "warning" : "text",
			});
		}
	}

	return parts;
}

function renderParts(parts: Piece[], colors: Colorizer): string {
	return parts.map((part) => colors.fg(part.color, part.text)).join(colors.fg("dim", SEP));
}

export function formatStatusLines(data: StatusData, width: number, colors: Colorizer = PLAIN): string[] {
	const safeWidth = Math.max(1, Math.floor(width));
	const now = data.now ?? Date.now();

	for (let tier = 0; tier <= 5; tier++) {
		const parts = buildParts(data, tier, now);
		if (!parts.length) return [];
		const plain = parts.map((part) => part.text).join(SEP);
		if (visibleWidth(plain) <= safeWidth) return [renderParts(parts, colors)];
	}

	// Narrow fallback: two lines (model+location, then the numbers), truncated
	// only if a single field is still wider than the terminal.
	const parts = buildParts(data, 3, now);
	if (parts.length <= 2) {
		const line = renderParts(parts, colors);
		return [truncateToWidth(line, safeWidth, colors.fg("dim", "…"))];
	}
	const first = renderParts(parts.slice(0, 2), colors);
	const second = renderParts(parts.slice(2), colors);
	return [
		truncateToWidth(first, safeWidth, colors.fg("dim", "…")),
		truncateToWidth(second, safeWidth, colors.fg("dim", "…")),
	];
}

function ollamaBalanceUrl(model: any): { url: string; needsAuth: boolean } | undefined {
	if (!model || (model.provider !== "ollama" && model.provider !== "ollama-cloud")) return undefined;
	let parsed: URL;
	try {
		parsed = new URL(model.baseUrl || "http://127.0.0.1:11434/v1");
	} catch {
		return undefined;
	}
	const host = parsed.hostname.toLowerCase();
	if (host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]") {
		return { url: `${parsed.protocol}//${parsed.host}/api/balance`, needsAuth: false };
	}
	if (host === "ollama.com" || host.endsWith(".ollama.com")) {
		return { url: "https://ollama.com/api/balance", needsAuth: true };
	}
	return undefined;
}

async function fetchLimits(ctx: ExtensionContext): Promise<LimitInfo | null> {
	const model = ctx.model;
	const target = ollamaBalanceUrl(model);
	if (!target || !model) return null;
	const headers: Record<string, string> = {};
	if (target.needsAuth) {
		try {
			const auth = await ctx.modelRegistry.getProviderAuth(model.provider);
			const key = auth?.auth?.apiKey;
			if (!key || key === "ollama") return null;
			headers.Authorization = `Bearer ${key}`;
		} catch {
			return null;
		}
	}
	const response = await fetch(target.url, {
		headers,
		redirect: "error",
		signal: AbortSignal.timeout(5000),
	});
	if (!response.ok) return null;
	return parseBalance(await response.json());
}

export default function (pi: ExtensionAPI) {
	let activeCtx: ExtensionContext | undefined;
	let activeTui: { requestRender(): void } | undefined;
	let timer: ReturnType<typeof setInterval> | undefined;
	let limitInfo: LimitInfo | undefined;
	let limitModelKey: string | undefined;
	let limitFetchedAt = 0;
	let limitFetching = false;

	let statsCache:
		| {
				key: string;
				tokens: SessionTokenStats;
				contextUsage: ReturnType<ExtensionContext["getContextUsage"]>;
		  }
		| undefined;
	let thresholdCache: { key: string; limit: number | undefined } | undefined;

	const modelKey = (model: any) => (model ? `${model.provider}/${model.id}` : "");
	const clearTimer = () => {
		if (timer) clearInterval(timer);
		timer = undefined;
	};

	const refreshLimits = async (ctx: ExtensionContext, force: boolean) => {
		const model = ctx.model;
		const key = modelKey(model);
		if (!key) {
			limitInfo = undefined;
			limitModelKey = undefined;
			return;
		}
		const now = Date.now();
		if (limitFetching) return;
		if (!force && now - limitFetchedAt < LIMIT_REFRESH_MS) return;
		if (limitModelKey !== key) {
			limitInfo = undefined;
			limitModelKey = key;
		}
		limitFetching = true;
		try {
			const next = await fetchLimits(ctx);
			if (modelKey(ctx.model) === key) {
				if (next !== null) limitInfo = next;
				else limitInfo = undefined;
			}
			limitFetchedAt = Date.now();
		} catch {
			// Keep any previous cached value; fail silently.
		} finally {
			limitFetching = false;
			activeTui?.requestRender();
		}
	};

	const getThreshold = (ctx: ExtensionContext, key: string): number | undefined => {
		if (thresholdCache?.key === key) return thresholdCache.limit;
		let limit: number | undefined;
		try {
			const model = ctx.model;
			if (model) limit = compactionLimit(pi.getSettings(), model);
		} catch {
			limit = undefined;
		}
		thresholdCache = { key, limit };
		return limit;
	};

	const getSessionData = (ctx: ExtensionContext, key: string) => {
		const sessionManager = ctx.sessionManager;
		const cacheKey = `${sessionManager.getSessionId()}|${sessionManager.getLeafId()}|${sessionManager.getEntryCount()}|${key}`;
		if (statsCache?.key === cacheKey) return statsCache;
		let tokens: SessionTokenStats = { input: 0, output: 0 };
		let contextUsage: ReturnType<ExtensionContext["getContextUsage"]>;
		try {
			tokens = summarizeEntries(sessionManager.getEntries());
		} catch {
			// Keep zeroed stats on failure.
		}
		try {
			contextUsage = ctx.getContextUsage();
		} catch {
			contextUsage = undefined;
		}
		statsCache = { key: cacheKey, tokens, contextUsage };
		return statsCache;
	};

	pi.on("session_start", (_event, ctx) => {
		clearTimer();
		if (ctx.mode !== "tui") return;
		activeCtx = ctx;
		limitInfo = undefined;
		limitFetchedAt = 0;
		limitModelKey = undefined;
		statsCache = undefined;
		thresholdCache = undefined;

		ctx.ui.setFooter((tui, theme, footerData) => {
			activeTui = tui;
			const unsubscribe = footerData.onBranchChange(() => tui.requestRender());
			void refreshLimits(ctx, true);
			return {
				dispose() {
					unsubscribe();
				},
				invalidate() {},
				render(width: number): string[] {
					try {
						const model = ctx.model;
						const key = modelKey(model);
						const session = getSessionData(ctx, key);
						const threshold = getThreshold(ctx, key);
						const contextUsage = session.contextUsage;
						let context: ContextInfo | undefined;
						if (threshold !== undefined && contextUsage) {
							const tokens = finite(contextUsage.tokens) ? contextUsage.tokens : null;
							const percent = tokens === null ? null : (tokens / threshold) * 100;
							context = { tokens, limit: threshold, percent };
						}
						const data: StatusData = {
							model: model?.id,
							effort: ctx.thinkingLevel,
							folder: formatFolder(ctx.cwd),
							branch: footerData.getGitBranch(),
							context,
							tokens: session.tokens,
							limits: limitModelKey === key ? limitInfo : undefined,
						};
						const colors: Colorizer = {
							fg: (color, text) => theme.fg(color, text),
						};
						return formatStatusLines(data, width, colors);
					} catch {
						return [];
					}
				},
			};
		});

		timer = setInterval(() => {
			if (activeCtx) void refreshLimits(activeCtx, false);
		}, LIMIT_REFRESH_MS);
		timer.unref?.();
	});

	pi.on("model_select", (_event, ctx) => {
		if (ctx.mode !== "tui") return;
		activeCtx = ctx;
		activeTui?.requestRender();
		void refreshLimits(ctx, true);
	});

	pi.on("thinking_level_select", () => {
		activeTui?.requestRender();
	});

	pi.on("session_shutdown", () => {
		clearTimer();
		activeCtx = undefined;
		activeTui = undefined;
		statsCache = undefined;
		thresholdCache = undefined;
	});
}
