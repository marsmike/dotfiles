/**
 * Keeps long tool results out of the model's memory (Mike, 19 Dec 2026: "prevent loading too much into the context
 * and better analyze on disk using scripts or apps").
 *
 * A text result over the limit is written to ~/.cache/pi-output in full. The model gets its beginning and end, its
 * size and the path, and works on the file with rg, jq, sqlite3 or a script. One worker had taken in 1.7 million
 * characters in nine minutes. PI_OUTPUT_LIMIT=0 turns it off, another number sets the limit for commands.
 */
import { mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const COMMANDS = Number(process.env.PI_OUTPUT_LIMIT ?? 12_000);
// Reading a file is a choice: skills, specifications and code must fit. Web pages carry their point early.
const LIMITS: Record<string, number> = { read: 45_000, web_search: 16_000, web_fetch: 16_000 };
const KEEP_DAYS = 3;

export function limitFor(tool: string, commands = COMMANDS): number {
	return commands <= 0 ? Infinity : (LIMITS[tool] ?? commands);
}

export function shorten(text: string, limit: number, file: string): string {
	if (text.length <= limit) return text;
	const head = text.slice(0, Math.floor(limit * 0.65));
	const tail = text.slice(-Math.floor(limit * 0.25));
	const lines = text.split("\n").length;
	return (
		`${head}\n\n[... cut here: the result has ${text.length} characters in ${lines} lines. All of it is in ${file}` +
		(/Full output: \S+/.test(tail) ? " (the command gave even more: see 'Full output' at the end)" : "") + "\n" +
		`Don't read it whole. Ask the file: count first, then filter with rg, jq, sqlite3 or a short script and print at most 40 lines.]\n\n${tail}`
	);
}

function forget(folder: string): void {
	const old = Date.now() - KEEP_DAYS * 86_400_000;
	for (const name of readdirSync(folder)) {
		const path = join(folder, name);
		if (name.endsWith(".txt") && statSync(path).mtimeMs < old) unlinkSync(path);
	}
}

export default function (pi: ExtensionAPI) {
	const folder = join(homedir(), ".cache", "pi-output");
	pi.on("tool_result", async (event) => {
		const limit = limitFor(event.toolName);
		const parts = event.content ?? [];
		if (!parts.some((p) => p.type === "text" && p.text.length > limit)) return;
		try {
			mkdirSync(folder, { recursive: true, mode: 0o700 });
			forget(folder);
			const content = parts.map((part, i) => {
				if (part.type !== "text" || part.text.length <= limit) return part;
				const id = String(event.toolCallId).replace(/[^\w-]/g, "").slice(-24);
				const file = join(folder, `${Date.now()}-${event.toolName}-${id}-${i}.txt`);
				writeFileSync(file, part.text, { mode: 0o600 });
				return { ...part, text: shorten(part.text, limit, file) };
			});
			return { content };
		} catch {
			return; // the full result is better than none
		}
	});
}
