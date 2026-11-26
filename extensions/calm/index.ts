import type { ExtensionAPI, ExtensionContext, MessageEndEvent, Theme, ToolRenderers } from "@earendil-works/pi-coding-agent";
import { Box, Container, Spacer, Text, type Component } from "@earendil-works/pi-tui";

const PREFERENCE = "pi-calm-preference";

type RenderContext = Parameters<NonNullable<ToolRenderers["renderCall"]>>[2];

const fileName = (path: unknown) => (typeof path === "string" ? (path.split("/").filter(Boolean).pop() ?? path) : "");

function describe(name: string, args: Record<string, unknown> | undefined): string {
	switch (name) {
		case "bash":
			return "Running a command";
		case "read":
			return `Reading ${fileName(args?.path)}`;
		case "edit":
		case "write":
			return `Editing ${fileName(args?.path)}`;
		case "web_search":
			return "Searching the web";
		case "web_fetch":
			return URL.canParse(String(args?.url)) ? `Fetching ${new URL(String(args?.url)).hostname}` : "Fetching a page";
		case "codemode":
			return "Running a script";
	}
	const server = name.match(/^mcp__([^_]+)__/)?.[1];
	return server ? `Using ${server[0].toUpperCase()}${server.slice(1)}` : `Running ${name}`;
}

function elapsed(ms: number): string {
	const seconds = Math.floor(ms / 1000);
	return seconds >= 60 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : `${seconds}s`;
}

function shell(theme: Theme, context: RenderContext, partial: boolean, content: Component, spacer: "above" | "below"): Component {
	const bg = (text: string) => theme.bg(partial ? "toolPendingBg" : context.isError ? "toolErrorBg" : "toolSuccessBg", text);
	const body = new Box(context.outputPad, 0, bg);
	body.addChild(content);
	const gap = new Box(0, 0, bg);
	gap.addChild(new Spacer(1));
	const wrap = new Container();
	wrap.addChild(spacer === "above" ? gap : body);
	wrap.addChild(spacer === "above" ? body : gap);
	return wrap;
}

const divider = (theme: Theme): Component => ({
	render: (width) => [theme.fg("dim", ` ${"─".repeat(Math.min(width - 2, 40))}`)],
	invalidate: () => {},
});

export default function calm(pi: ExtensionAPI) {
	let on = true;
	let ui: ExtensionContext["ui"] | undefined;
	const rows = new Map<string, () => void>();
	const running = new Map<string, string>();
	let phase = "Thinking";
	let runStart = 0;
	let timer: ReturnType<typeof setInterval> | undefined;
	const dividers = new Set<string>();
	let lastToolCall: string | undefined;
	let updated = false;

	const track = (message: MessageEndEvent["message"]) => {
		if (message.role === "user") {
			lastToolCall = undefined;
			updated = false;
		}
		if (message.role !== "assistant") return;
		const hasText = message.content.some((part) => part.type === "text" && part.text.trim());
		const calls = message.content.flatMap((part) => (part.type === "toolCall" ? [part.id] : []));
		if (calls.length > 0) {
			updated ||= hasText;
			lastToolCall = calls.at(-1);
			return;
		}
		if (lastToolCall && updated && hasText) {
			dividers.add(lastToolCall);
			rows.get(lastToolCall)?.();
		}
		lastToolCall = undefined;
		updated = false;
	};

	const show = () => {
		if (!ui || !runStart || !on) return;
		const current = [...running.values()].at(-1) ?? phase;
		ui.setWorkingMessage(`${current} · ${elapsed(Date.now() - runStart)}`);
	};

	const apply = () => {
		ui?.setHiddenThinkingLabel(on ? "" : undefined);
		if (on) show();
		else ui?.setWorkingMessage();
		for (const invalidate of [...rows.values()]) invalidate();
	};

	const toggle = (ctx: ExtensionContext) => {
		on = !on;
		ui = ctx.ui;
		pi.appendEntry(PREFERENCE, { on });
		apply();
		ctx.ui.notify(on ? "Calm on" : "Calm off", "info");
	};

	pi.registerToolRenderer((toolName, next) => {
		const native = next();
		return {
			renderShell: "self",
			renderCall(args, theme, context) {
				rows.set(context.toolCallId, context.invalidate);
				if (on) return dividers.has(context.toolCallId) ? divider(theme) : new Container();
				context.state.call = native?.renderCall?.(args, theme, { ...context, lastComponent: context.state.call });
				const fallback = new Text(`${theme.fg("toolTitle", theme.bold(toolName))} ${theme.fg("muted", JSON.stringify(args))}`, 0, 0);
				return shell(theme, context, context.isPartial, context.state.call ?? fallback, "above");
			},
			renderResult(result, options, theme, context) {
				if (on) return new Container();
				context.state.result = native?.renderResult?.(result, options, theme, { ...context, lastComponent: context.state.result });
				const text = result.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");
				const fallback = new Text(theme.fg("toolOutput", options.expanded ? text : text.split("\n").slice(0, 10).join("\n")), 0, 0);
				return shell(theme, context, options.isPartial, context.state.result ?? fallback, "below");
			},
		};
	});

	pi.registerCommand("calm", { description: "Toggle Calm for this session", handler: async (_args, ctx) => toggle(ctx) });
	pi.registerShortcut("ctrl+alt+c", { description: "Toggle Calm", handler: async (ctx) => toggle(ctx) });

	pi.on("session_start", async (_event, ctx) => {
		ui = ctx.ui;
		const saved = ctx.sessionManager
			.getBranch()
			.filter((entry) => entry.type === "custom" && entry.customType === PREFERENCE)
			.at(-1);
		dividers.clear();
		lastToolCall = undefined;
		updated = false;
		for (const entry of ctx.sessionManager.getBranch()) if (entry.type === "message") track(entry.message);
		on = !(saved?.type === "custom" && (saved.data as { on?: boolean } | undefined)?.on === false);
		apply();
	});

	pi.on("agent_start", async (_event, ctx) => {
		ui = ctx.ui;
		runStart = Date.now();
		phase = "Thinking";
		running.clear();
		show();
		timer ??= setInterval(show, 1000);
	});

	pi.on("message_update", async (event) => {
		if (event.message.role !== "assistant") return;
		const next = event.message.content.at(-1)?.type === "text" ? "Responding" : "Thinking";
		if (next === phase) return;
		phase = next;
		show();
	});

	pi.on("message_end", async (event) => track(event.message));

	pi.on("tool_execution_start", async (event) => {
		running.set(event.toolCallId, describe(event.toolName, event.args));
		show();
	});

	pi.on("tool_execution_end", async (event) => {
		running.delete(event.toolCallId);
		phase = "Thinking";
		show();
	});

	pi.on("agent_settled", async () => {
		clearInterval(timer);
		timer = undefined;
		runStart = 0;
		running.clear();
		ui?.setWorkingMessage();
	});
}
