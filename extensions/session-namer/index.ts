import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

const THINKING = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

function parseModel(value: unknown) {
	if (!value || typeof value !== "object" || !("model" in value) || typeof value.model !== "string" || !("thinking" in value)) return;
	const [provider, ...parts] = value.model.trim().split("/");
	const id = parts.join("/");
	const thinking = THINKING.find(level => level === value.thinking);
	if (!provider || !id || !thinking) return;
	return { provider, id, reasoning: thinking === "off" ? undefined : thinking };
}

const ENTRY = "resource-rename";
const RECHECK_EVERY = 5;
const TAB_LIMIT = 28;

type Alias = { tabName: string; manual?: boolean };
type Names = { session: string; tab: string };
type BranchEntry = { type: string; customType?: string; data?: unknown; message?: { role: string; content: unknown } };

const herdr = () => process.env.HERDR_BIN_PATH?.trim() || "herdr";
const inHerdr = () => process.env.HERDR_ENV === "1";

const textOf = (content: unknown) =>
	typeof content === "string"
		? content
		: Array.isArray(content)
			? content.flatMap((part) => (part?.type === "text" ? [part.text as string] : [])).join("\n")
			: "";

const clip = (text: string, length: number) => (text.length > length ? `${text.slice(0, length)}…` : text);

function latestAlias(branch: BranchEntry[]): Alias | undefined {
	let alias: Alias | undefined;
	for (const entry of branch) {
		const data = entry.data as Partial<Alias> | undefined;
		if (entry.type === "custom" && entry.customType === ENTRY && typeof data?.tabName === "string") alias = { tabName: data.tabName, manual: data.manual };
	}
	return alias;
}

const userTexts = (branch: BranchEntry[]) => branch.filter((entry) => entry.message?.role === "user").map((entry) => textOf(entry.message?.content));

function namingPrompt(branch: BranchEntry[], current: Names | undefined, force: boolean) {
	const users = userTexts(branch);
	const picked = users.length > 6 ? [...users.slice(0, 3), "…", ...users.slice(-3)] : users;
	const reply = textOf(branch.findLast((entry) => entry.message?.role === "assistant")?.message?.content);
	const keep = current && !force
		? `The current names are session "${current.session}" and tab "${current.tab}". Answer {"keep": true} unless the overall goal has clearly changed.`
		: "Give new names.";
	return `Name this coding-agent session. Answer with JSON only: {"keep": true} or {"session": "...", "tab": "..."}.

- tab: at most ${TAB_LIMIT} characters, readable at a glance in a sidebar. If the user identifies a ticket such as #123 or IM-6462, start with its identifier, then the topic in two to four words. Use sentence case.
- session: one line of at most 70 characters describing the overall goal.
- Name the overall goal, not the current step.

${keep}

User messages:
${picked.map((text) => `- ${clip(text, 600)}`).join("\n")}

Latest agent reply:
${clip(reply, 800)}`;
}

function fitTab(tab: string) {
	const text = tab.trim();
	if (text.length <= TAB_LIMIT) return text;
	const cut = text.slice(0, TAB_LIMIT + 1).lastIndexOf(" ");
	return cut > 0 ? text.slice(0, cut) : text.slice(0, TAB_LIMIT);
}

function parseNames(text: string): Names | "keep" | undefined {
	const json = text.match(/\{[\s\S]*\}/)?.[0];
	if (!json) return undefined;
	try {
		const value = JSON.parse(json) as { keep?: boolean; session?: unknown; tab?: unknown };
		if (value.keep) return "keep";
		if (typeof value.session !== "string" || typeof value.tab !== "string" || !value.session.trim() || !value.tab.trim()) return undefined;
		return { session: value.session.trim(), tab: fitTab(value.tab) };
	} catch {
		return undefined;
	}
}

export default function sessionNamer(pi: ExtensionAPI) {
	let ownsName = false;
	let revision = 0;
	let checkedAt = 0;
	let recheck = false;
	let running = false;
	let warned = false;

	const currentTab = async () => {
		const pane = await pi.exec(herdr(), ["pane", "current", "--current"], { timeout: 10_000 });
		const tabId = pane.code === 0 ? (JSON.parse(pane.stdout)?.result?.pane?.tab_id as string | undefined) : undefined;
		if (!tabId) return undefined;
		const tab = await pi.exec(herdr(), ["tab", "get", tabId], { timeout: 10_000 });
		const info = tab.code === 0 ? JSON.parse(tab.stdout)?.result?.tab : undefined;
		return { id: tabId, label: String(info?.label ?? ""), number: Number(info?.number) };
	};

	const apply = async (names: Names, manual = false) => {
		const request = ++revision;
		pi.setSessionName(names.session);
		pi.appendEntry(ENTRY, { tabName: names.tab, ...(manual ? { manual } : {}) });
		if (!inHerdr()) return;
		const tab = await currentTab().catch(() => undefined);
		if (tab && ownsName && request === revision) await pi.exec(herdr(), ["tab", "rename", tab.id, names.tab], { timeout: 10_000 });
	};

	const name = async (ctx: ExtensionContext, force: boolean) => {
		const settings = pi.getSettings();
		const setting = parseModel("sessionNamer" in settings ? settings.sessionNamer : undefined);
		const model = setting && ctx.modelRegistry.find(setting.provider, setting.id);
		if (!model || !setting) {
			if (!warned) {
				const reason = setting ? `Pi has no model ${setting.provider}/${setting.id}.` : `Set sessionNamer.model to "<provider>/<model>" and sessionNamer.thinking to one of ${THINKING.join(", ")} in Pi settings.`;
				ctx.ui.notify(`Session naming is off. ${reason}`, "warning");
			}
			warned = true;
			return;
		}
		if (running && !force) return;
		const request = ++revision;
		running = true;
		try {
			const branch = ctx.sessionManager.getBranch() as BranchEntry[];
			const session = pi.getSessionName();
			const alias = latestAlias(branch);
			const current = session && alias ? { session, tab: alias.tabName } : undefined;
			const response = await ctx.modelRegistry.complete(
				model,
				{ messages: [{ role: "user", timestamp: Date.now(), content: [{ type: "text", text: namingPrompt(branch, current, force) }] }] },
				{ maxTokens: 2000, reasoning: setting.reasoning },
			);
			const names = parseNames(textOf(response.content));
			if (!ownsName || request !== revision) return;
			running = false;
			if (names && names !== "keep" && (force || names.session !== current?.session || names.tab !== current?.tab)) await apply(names);
		} catch {
			return;
		} finally {
			if (request === revision) running = false;
		}
	};

	pi.on("session_start", async (_event, ctx) => {
		const request = ++revision;
		running = false;
		const branch = ctx.sessionManager.getBranch() as BranchEntry[];
		ownsName = ctx.mode === "tui" && !branch.some(entry => entry.type === "custom" && entry.customType === "code-review.origin");
		if (!ownsName) return;
		recheck = false;
		warned = false;
		checkedAt = userTexts(branch).length;
		const alias = latestAlias(branch);
		if (!alias || !inHerdr()) return;
		const tab = await currentTab().catch(() => undefined);
		if (tab && ownsName && request === revision && tab.label === String(tab.number)) await pi.exec(herdr(), ["tab", "rename", tab.id, alias.tabName], { timeout: 10_000 });
	});

	pi.on("session_shutdown", () => {
		ownsName = false;
		running = false;
		revision++;
	});

	pi.on("session_compact", () => {
		recheck = true;
	});

	pi.on("agent_settled", (_event, ctx) => {
		if (!ownsName) return;
		const branch = ctx.sessionManager.getBranch() as BranchEntry[];
		const users = userTexts(branch).length;
		const unnamed = !pi.getSessionName() || !latestAlias(branch);
		const due = recheck || users >= checkedAt + RECHECK_EVERY;
		if (latestAlias(branch)?.manual || !(unnamed || due)) return;
		checkedAt = users;
		recheck = false;
		void name(ctx, false);
	});

	pi.registerCommand("rename", {
		description: "Rename the session and Herdr tab. With text, use it as the tab name and stop automatic renaming.",
		handler: async (args, ctx) => {
			if (!ownsName) return;
			const tab = args.trim();
			if (tab) {
				running = false;
				await apply({ session: tab, tab: fitTab(tab) }, true);
			} else await name(ctx, true);
		},
	});
}
