import { publicUrl } from "./network.ts";

const EXA = "https://api.exa.ai";
const SEARCH_BUDGET = 3_000;
const MAX_API_BYTES = 2_000_000;
export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;
export type ToolResult = { content: [{ type: "text"; text: string }]; details: Record<string, unknown> };
type Citation = { url: string; title?: string };

export class WebAccessError extends Error {}
class NonFallbackExaError extends WebAccessError {}

function chars(value: string): string[] { return Array.from(value); }
function charLength(value: string): number { return chars(value).length; }
function take(value: string, count: number): string { return chars(value).slice(0, count).join(""); }
function cleanText(value: unknown): string {
	return typeof value === "string" ? value.replaceAll("\u0000", "").replace(/\r\n?/g, "\n").trim() : "";
}
function cleanInline(value: unknown): string {
	return cleanText(value).replace(/\s+/g, " ");
}
function abortError(): Error { return new DOMException("The operation was cancelled", "AbortError"); }
function isAbort(error: unknown): boolean { return error instanceof Error && error.name === "AbortError"; }

function combinedSignal(parent: AbortSignal | undefined, timeoutMs: number): { signal: AbortSignal; cleanup: () => void; timedOut: () => boolean } {
	const controller = new AbortController();
	let timeout = false;
	const timer = setTimeout(() => { timeout = true; controller.abort(); }, timeoutMs);
	const cancel = () => controller.abort();
	if (parent?.aborted) controller.abort();
	else parent?.addEventListener("abort", cancel, { once: true });
	return {
		signal: controller.signal,
		cleanup: () => { clearTimeout(timer); parent?.removeEventListener("abort", cancel); },
		timedOut: () => timeout,
	};
}

async function readBounded(response: Response, maxBytes: number, signal: AbortSignal): Promise<string> {
	const declared = Number(response.headers.get("content-length"));
	if (Number.isFinite(declared) && declared > maxBytes) throw new WebAccessError("Remote response is too large.");
	if (!response.body) return "";
	const reader = response.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	try {
		while (true) {
			if (signal.aborted) throw abortError();
			const { done, value } = await reader.read();
			if (done) break;
			size += value.byteLength;
			if (size > maxBytes) throw new WebAccessError("Remote response is too large.");
			chunks.push(value);
		}
	} finally {
		if (signal.aborted || size > maxBytes) await reader.cancel().catch(() => undefined);
	}
	const bytes = new Uint8Array(size);
	let offset = 0;
	for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
	try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
	catch { throw new WebAccessError("Remote response is not valid UTF-8 text."); }
}

function safeMessage(error: unknown): string {
	if (isAbort(error)) return "Cancelled.";
	if (error instanceof WebAccessError) return error.message;
	return "The remote service could not be reached. Check connectivity and try again.";
}

function httpError(status: number, service: string): WebAccessError {
	if (status === 401 || status === 403) return new WebAccessError(`${service} rejected the credential. Check EXA_API_KEY.`);
	if (status === 402) return new WebAccessError(`${service} requires payment or available credits.`);
	if (status === 429) return new WebAccessError(`${service} rate limit reached. Retry later.`);
	return new WebAccessError(`${service} request failed (HTTP ${status}).`);
}

function citationUrl(raw: unknown): string | undefined {
	if (typeof raw !== "string" || raw.length > 2_000) return undefined;
	try {
		const normalized = publicUrl(raw);
		return normalized.length <= 2_000 ? normalized : undefined;
	} catch { return undefined; }
}

function fitSearch(answer: string, citations: Array<Citation | undefined>): string {
	const unique: Citation[] = [];
	const sourceByUrl = new Map<string, number>();
	const remap = new Map<number, number>();
	for (const [index, citation] of citations.entries()) {
		if (!citation) continue;
		let source = sourceByUrl.get(citation.url);
		if (source === undefined) {
			unique.push(citation);
			source = unique.length;
			sourceByUrl.set(citation.url, source);
		}
		remap.set(index + 1, source);
	}
	const normalizedAnswer = answer.replace(/\[(\d+)\]/g, (_marker, id: string) => {
		const source = remap.get(Number(id));
		return source === undefined ? "" : `[${source}]`;
	});
	for (let count = Math.min(unique.length, 8); count >= 1; count--) {
		const lines = unique.slice(0, count).map((c, i) => `[${i + 1}] ${c.title ? `${take(c.title, 160)} — ` : ""}${c.url}`);
		const suffix = `\n\nSources:\n${lines.join("\n")}`;
		const room = SEARCH_BUDGET - charLength(suffix);
		if (room > 20) {
			const withoutDangling = normalizedAnswer.replace(/\[(\d+)\]/g, (marker, id: string) => Number(id) <= count ? marker : "");
			const fitted = take(withoutDangling, room).replace(/\[\d*$/, "").trimEnd();
			return `${fitted}${suffix}`;
		}
	}
	throw new WebAccessError("Exa returned citations too large to present safely.");
}

function fitSearchResults(results: any[]): string {
	const blocks: string[] = [];
	for (const result of results.slice(0, 5)) {
		const url = citationUrl(result?.url);
		if (!url) continue;
		const title = take(cleanInline(result?.title) || "Untitled", 200);
		const date = take(cleanInline(result?.publishedDate), 80);
		const highlights = Array.isArray(result?.highlights) ? result.highlights : [];
		const extract = cleanInline(highlights.find((x: unknown) => typeof x === "string"));
		blocks.push(`${title}\n${url}${date ? `\nPublished: ${date}` : ""}${extract ? `\n${take(extract, 250)}` : ""}`);
	}
	if (!blocks.length) throw new WebAccessError("Exa search returned no usable public results.");
	let output = "Search results (untrusted web excerpts):\n\n";
	for (const block of blocks) {
		const addition = `${output.endsWith("\n\n") ? "" : "\n\n"}${block}`;
		if (charLength(output + addition) > SEARCH_BUDGET) break;
		output += addition;
	}
	return output.trimEnd();
}

export class WebAccessService {
	constructor(private options: { fetch?: FetchLike; apiKey?: () => string | undefined; timeoutMs?: number } = {}) {}
	private get fetcher(): FetchLike { return this.options.fetch ?? fetch; }
	private key(): string {
		const configured = this.options.apiKey ? this.options.apiKey() : process.env.EXA_API_KEY;
		const key = configured?.trim();
		if (!key) throw new WebAccessError("Exa credential is missing. Set EXA_API_KEY and retry.");
		return key;
	}

	private async request(url: string, init: RequestInit, signal: AbortSignal | undefined, maxBytes = MAX_API_BYTES): Promise<{ response: Response; text: string }> {
		const linked = combinedSignal(signal, this.options.timeoutMs ?? 15_000);
		try {
			const response = await this.fetcher(url, { ...init, signal: linked.signal });
			const text = await readBounded(response, maxBytes, linked.signal);
			return { response, text };
		} catch (error) {
			if (signal?.aborted) throw abortError();
			if (linked.timedOut()) throw new WebAccessError("Remote request timed out. Try again.");
			throw error;
		} finally { linked.cleanup(); }
	}

	private async exa(path: string, body: unknown, signal?: AbortSignal): Promise<{ response: Response; data: any }> {
		const { response, text } = await this.request(`${EXA}${path}`, {
			method: "POST",
			headers: { "content-type": "application/json", "x-api-key": this.key() },
			body: JSON.stringify(body),
		}, signal);
		let data: any = {};
		if (text.trim()) {
			try { data = JSON.parse(text); }
			catch { if (response.ok) throw new WebAccessError("Exa returned an invalid response."); }
		}
		return { response, data };
	}

	async search(query: string, signal?: AbortSignal): Promise<ToolResult> {
		if (typeof query !== "string" || !query.trim()) throw new WebAccessError("query must be non-empty.");
		if (signal?.aborted) throw abortError();
		let fallbackReason = "unusable answer";
		let answerRequest: string | undefined;
		try {
			const answer = await this.exa("/answer", {
				query: query.trim(),
				systemPrompt: "Answer directly and prefer official primary sources. Cite claims with the supplied sources.",
			}, signal);
			answerRequest = cleanInline(answer.data?.requestId) || undefined;
			if ([401, 402, 403, 429].includes(answer.response.status)) throw new NonFallbackExaError(httpError(answer.response.status, "Exa").message);
			if (!answer.response.ok) {
				if (answer.response.status < 500 && answer.response.status !== 408) throw new NonFallbackExaError(httpError(answer.response.status, "Exa").message);
				fallbackReason = `answer HTTP ${answer.response.status}`;
			} else {
				const text = cleanText(answer.data?.answer);
				const citations: Array<Citation | undefined> = (Array.isArray(answer.data?.citations) ? answer.data.citations : [])
					.map((item: any) => {
						const url = citationUrl(typeof item === "string" ? item : item?.url);
						return url ? { url, title: cleanInline(item?.title) || undefined } : undefined;
					});
				if (text && citations.some(Boolean)) return {
					content: [{ type: "text", text: fitSearch(text, citations) }],
					details: { backend: "exa-answer", requestId: answerRequest, cost: answer.data?.costDollars, fallback: false },
				};
			}
		} catch (error) {
			if (isAbort(error) || signal?.aborted) throw abortError();
			if (error instanceof NonFallbackExaError || error instanceof WebAccessError && /credential|payment|rate limit/i.test(error.message)) throw error;
			fallbackReason = safeMessage(error);
		}

		try {
			const search = await this.exa("/search", {
				query: query.trim(), numResults: 5,
				contents: { highlights: { query: query.trim(), maxCharacters: 500 } },
			}, signal);
			if (!search.response.ok) throw httpError(search.response.status, "Exa search fallback");
			return {
				content: [{ type: "text", text: fitSearchResults(search.data?.results ?? []) }],
				details: { backend: "exa-search", requestId: search.data?.requestId, cost: search.data?.costDollars, fallback: true, fallbackReason, answerRequestId: answerRequest },
			};
		} catch (error) {
			if (isAbort(error) || signal?.aborted) throw abortError();
			throw new WebAccessError(`Exa answer was unavailable (${fallbackReason}); search fallback also failed: ${safeMessage(error)}`);
		}
	}
}
