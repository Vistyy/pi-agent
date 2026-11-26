import { afterAll, expect, it } from "vitest";
import { Check } from "typebox/value";
import { createAgentSession, DefaultResourceLoader, getAgentDir, ModelRuntime, SessionManager, SettingsManager } from "@earendil-works/pi-coding-agent";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const settingsManager = SettingsManager.inMemory();
const resourceLoader = new DefaultResourceLoader({ cwd, agentDir: getAgentDir(), settingsManager,
	noExtensions: true, noSkills: true, noThemes: true, noPromptTemplates: true, noContextFiles: true,
	additionalExtensionPaths: [fileURLToPath(new URL("../index.ts", import.meta.url))] });
await resourceLoader.reload();
const modelRuntime = await ModelRuntime.create({ allowModelNetwork: false });
const { session } = await createAgentSession({ cwd, modelRuntime, resourceLoader, settingsManager, noTools: "builtin", sessionManager: SessionManager.inMemory(cwd) });
await session.bindExtensions({});
afterAll(() => session.dispose());
const tool = session.agent.state.tools.find(tool => tool.name === "web_fetch");
if (!tool) throw new Error("The page-fetch tool was not registered.");

it("registers only search and URL-based page fetching without extension errors", () => {
	expect(resourceLoader.getExtensions().errors).toEqual([]);
	expect(session.agent.state.tools.map(tool => tool.name).sort()).toEqual(["web_fetch", "web_search"]);
});

it("accepts URL-based reads with omitted or nullable paging fields", () => {
	expect(Check(tool.parameters, { url: "https://example.com" })).toBe(true);
	expect(Check(tool.parameters, { url: "https://example.com", offset: null, maxChars: null })).toBe(true);
	expect(Check(tool.parameters, { url: "https://example.com", offset: 1000, maxChars: 1000 })).toBe(true);
	expect(Check(tool.parameters, { url: "" })).toBe(false);
	expect(Check(tool.parameters, { url: "https://example.com", offset: -1 })).toBe(false);
	expect(Check(tool.parameters, { contentRef: "old-reference", offset: 0 })).toBe(false);
	expect(Check(tool.parameters, { url: "https://example.com", question: "old local focus" })).toBe(false);
});

it("keeps private-URL protection when fields are null or omitted", async () => {
	await expect(tool.execute("blocked-page", { url: "http://127.0.0.1/", offset: null, maxChars: null }, undefined)).rejects.toThrow("Local and private network URLs are not allowed.");
});
