import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { checkCommand, checkTool } from "./rules.ts";

const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

function parseModel(value: unknown) {
	if (!value || typeof value !== "object" || !("model" in value) || typeof value.model !== "string" || !("thinking" in value)) return;
	const [provider, ...parts] = value.model.trim().split("/");
	const id = parts.join("/");
	const thinking = THINKING.find(level => level === value.thinking);
	if (!provider || !id || !thinking) return;
	return { provider, id, reasoning: thinking === "off" ? undefined : thinking };
}

const YES = "Yes";
const NO = "No";
const NO_WITH_NOTE = "No, and tell the agent…";

export default function permissions(pi: ExtensionAPI) {
	const explain = async (ctx: ExtensionContext, call: string, signal?: AbortSignal) => {
		const settings = pi.getSettings();
		const setting = parseModel("permissions" in settings ? settings.permissions : undefined);
		if (!setting) return undefined;
		const model = ctx.modelRegistry.find(setting.provider, setting.id);
		if (!model) return `No explanation. Pi has no model ${setting.provider}/${setting.id}.`;
		try {
			const response = await ctx.modelRegistry.complete(
				model,
				{
					messages: [{
						role: "user",
						timestamp: Date.now(),
						content: [{ type: "text", text: `A coding agent wants to run the tool call below. In one or two plain sentences, tell the user what it will do and what it changes, such as which pull request, pipeline, resource or environment. Do not judge whether it is safe.\n\n${call}` }],
					}],
				},
				{ maxTokens: 2000, reasoning: setting.reasoning, signal },
			);
			return response.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("").trim() || undefined;
		} catch {
			return undefined;
		}
	};

	pi.on("tool_call", async (event, ctx) => {
		const command = event.toolName === "bash" ? (event.input as { command?: unknown }).command : undefined;
		const verdict = typeof command === "string" ? checkCommand(command, process.env.HOME ?? "", ctx.cwd) : checkTool(event.toolName);
		if (verdict.action === "allow") return undefined;
		if (verdict.action === "block") return { block: true, reason: `Blocked by the permissions extension: ${verdict.reason}` };
		if (!ctx.hasUI) return { block: true, reason: `Needs the user's approval, which is not available here: ${verdict.reason}` };

		const call = typeof command === "string" ? command : `${event.toolName} ${JSON.stringify(event.input, null, 1)}`;
		const explanation = await explain(ctx, call, ctx.signal);
		pi.events.emit("herdr:blocked", { active: true, label: "Permission" });
		try {
			const title = [`Allow? ${verdict.reason}`, explanation, call.length > 1500 ? `${call.slice(0, 1500)}…` : call].filter(Boolean).join("\n\n");
			const choice = await ctx.ui.select(title, [YES, NO, NO_WITH_NOTE], { signal: ctx.signal });
			if (choice === YES) return undefined;
			const note = choice === NO_WITH_NOTE ? (await ctx.ui.input("Tell the agent:", "", { signal: ctx.signal }))?.trim() : undefined;
			return { block: true, reason: note ? `The user declined this action and said: ${note}` : "The user declined this action." };
		} finally {
			pi.events.emit("herdr:blocked", { active: false });
		}
	});
}
