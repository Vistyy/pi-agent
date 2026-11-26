import { appendFileSync, mkdirSync, readFileSync, watch, type FSWatcher } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

type InboxEvent =
	| { type: "open"; pid: number }
	| { type: "note"; pid: number; id: string; file?: string; line?: number; side?: string; body?: string; replyTo?: string }
	| { type: "edit"; pid: number; id: string; body: string }
	| { type: "close"; pid: number };

const MESSAGE = "hunk-review";
const BATCH_MS = 2000;

const isAlive = (pid: number) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};

function describe(event: InboxEvent): string {
	switch (event.type) {
		case "note": {
			const where = event.file ? `${event.file} ${event.side ?? "new"} line ${event.line}` : "review";
			const thread = event.replyTo ? `, reply to ${event.replyTo}` : "";
			return `- ${where} (${event.id}${thread}): ${event.body}`;
		}
		case "edit":
			return `- edited ${event.id}: ${event.body}`;
		default:
			return "";
	}
}

export default function hunkReview(pi: ExtensionAPI) {
	let ctx: ExtensionContext | undefined;
	let watcher: FSWatcher | undefined;
	let offset = 0;
	const reviews = new Set<number>();
	const pending: InboxEvent[] = [];
	let closed = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let liveness: ReturnType<typeof setInterval> | undefined;

	const flush = () => {
		timer = undefined;
		const wake = pending.some((event) => event.type === "note");
		if (!ctx?.isIdle() || (!wake && !closed)) return;
		const lines = [
			...(pending.length > 0 ? ["The user wrote in the Hunk review. Reply to each note in its thread, as the walkthrough skill describes.", ...pending.map(describe)] : []),
			...(closed ? ["The user closed the Hunk review."] : []),
		];
		pi.sendMessage({ customType: MESSAGE, content: lines.join("\n"), display: true }, { triggerTurn: wake });
		pending.length = 0;
		closed = false;
	};

	const schedule = () => {
		clearTimeout(timer);
		timer = setTimeout(flush, BATCH_MS);
	};

	const close = (pid: number) => {
		if (!reviews.delete(pid)) return;
		closed = true;
		schedule();
	};

	const read = (inbox: string) => {
		const text = readFileSync(inbox, "utf8");
		const fresh = text.slice(offset);
		const complete = fresh.lastIndexOf("\n") + 1;
		offset += complete;
		for (const line of fresh.slice(0, complete).split("\n").filter(Boolean)) {
			const event = JSON.parse(line) as InboxEvent;
			if (event.type === "open") reviews.add(event.pid);
			else if (event.type === "close") close(event.pid);
			else {
				pending.push(event);
				schedule();
			}
		}
	};

	pi.on("session_start", async (_event, context) => {
		ctx = context;
		watcher?.close();
		delete process.env.HUNK_PI_INBOX;
		if (context.mode !== "tui" || context.sessionManager.getBranch().some(entry => entry.type === "custom" && entry.customType === "code-review.origin")) return;
		const directory = join(process.env.XDG_STATE_HOME || join(homedir(), ".local", "state"), "pi", "hunk-review");
		mkdirSync(directory, { recursive: true, mode: 0o700 });
		const inbox = join(directory, `${context.sessionManager.getSessionId()}.jsonl`);
		appendFileSync(inbox, "", { mode: 0o600 });
		offset = readFileSync(inbox, "utf8").length;
		process.env.HUNK_PI_INBOX = inbox;
		watcher = watch(inbox, () => read(inbox));
		liveness ??= setInterval(() => {
			for (const pid of reviews.keys()) if (!isAlive(pid)) close(pid);
		}, 5000);
	});

	pi.on("agent_settled", async (_event, context) => {
		ctx = context;
		if (pending.length > 0 || closed) schedule();
	});

	pi.on("session_shutdown", async () => {
		watcher?.close();
		clearInterval(liveness);
		clearTimeout(timer);
		liveness = undefined;
		pending.length = 0;
		reviews.clear();
		closed = false;
		ctx = undefined;
		delete process.env.HUNK_PI_INBOX;
	});
}
