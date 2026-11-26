import { lookup } from "node:dns/promises";
import { get as httpGet, type IncomingMessage } from "node:http";
import { get as httpsGet } from "node:https";
import { isIP, type LookupFunction } from "node:net";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import ipaddr from "ipaddr.js";

const MAX_RESPONSE_BYTES = 2_000_000;

export class WebError extends Error {}
export const take = (text: string, count: number) => Array.from(text).slice(0, count).join("");

function publicAddress(address: string): boolean {
	try { return ipaddr.process(address).range() === "unicast"; }
	catch { return false; }
}

export function publicUrl(raw: string): string {
	let url: URL;
	try { url = new URL(raw); }
	catch { throw new WebError("URL must be a public HTTP or HTTPS URL."); }
	if (!["http:", "https:"].includes(url.protocol)) throw new WebError("URL must use HTTP or HTTPS.");
	if (url.username || url.password) throw new WebError("URLs containing credentials are not allowed.");
	const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
	if (isIP(host) ? !publicAddress(host) : !host.includes(".") || host === "localhost" || [".localhost", ".local", ".localdomain", ".internal", ".lan", ".home.arpa"].some(suffix => host.endsWith(suffix))) {
		throw new WebError("Local and private network URLs are not allowed.");
	}
	url.hash = "";
	return url.toString();
}

export function deadline(parent: AbortSignal | undefined, milliseconds: number): AbortSignal {
	const timeout = AbortSignal.timeout(milliseconds);
	return parent ? AbortSignal.any([parent, timeout]) : timeout;
}

export async function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
	let cancel = () => {};
	try {
		return await Promise.race([work, new Promise<never>((_resolve, reject) => {
			cancel = () => reject(signal.reason);
			if (signal.aborted) cancel();
			else signal.addEventListener("abort", cancel, { once: true });
		})]);
	} finally { signal.removeEventListener("abort", cancel); }
}

type Resolve = (host: string) => Promise<string[]>;
const resolve: Resolve = async host => isIP(host) ? [host] : (await lookup(host, { all: true, verbatim: true })).map(answer => answer.address);

export async function readPublicPage(raw: string, signal: AbortSignal, resolver: Resolve = resolve) {
	let url = publicUrl(raw);
	for (let redirects = 0; redirects <= 5; redirects++) {
		const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
		const addresses = await abortable(resolver(host), signal);
		signal.throwIfAborted();
		if (!addresses.length || addresses.some(address => !publicAddress(address))) throw new WebError("The URL resolves to a local or private network address.");
		const records = addresses.map(address => ({ address, family: isIP(address) }));
		const pinnedLookup: LookupFunction = (_host, options, callback) => {
			const candidates = options.family ? records.filter(record => record.family === options.family) : records;
			const first = candidates[0];
			if (!first) callback(new Error("No public address for requested family"), "", 0);
			else if (options.all) callback(null, candidates);
			else callback(null, first.address, first.family);
		};
		const response = await new Promise<IncomingMessage>((accept, reject) => {
			const get = url.startsWith("https:") ? httpsGet : httpGet;
			get(url, { signal, lookup: pinnedLookup, agent: false, headers: { accept: "text/html, text/plain, application/json", "accept-encoding": "gzip, deflate, br" } }, accept).once("error", reject);
		});
		try {
			const status = response.statusCode ?? 0;
			if (status >= 300 && status < 400) {
				const location = response.headers.location;
				if (!location) throw new WebError("Page returned a redirect without a location.");
				url = publicUrl(new URL(location, url).toString());
				continue;
			}
			if (status < 200 || status >= 300) throw new WebError(`Page fetch failed (HTTP ${status}).`);
			if (Number(response.headers["content-length"]) > MAX_RESPONSE_BYTES) throw new WebError("Remote response is too large.");
			const encoding = response.headers["content-encoding"];
			const decoder = encoding === "gzip" ? createGunzip() : encoding === "deflate" ? createInflate() : encoding === "br" ? createBrotliDecompress() : undefined;
			const body = decoder ? response.pipe(decoder) : response;
			if (decoder) response.once("error", error => decoder.destroy(error));
			const chunks: Uint8Array[] = [];
			let size = 0;
			try {
				for await (const chunk of body) {
					if (!(chunk instanceof Uint8Array)) throw new WebError("Page returned invalid response bytes.");
					size += chunk.byteLength;
					if (size > MAX_RESPONSE_BYTES) throw new WebError("Remote response is too large.");
					chunks.push(chunk);
				}
				return { url, type: response.headers["content-type"]?.split(";")[0].trim().toLowerCase() ?? "", text: new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)) };
			} finally { decoder?.destroy(); }
		} finally { response.destroy(); }
	}
	throw new WebError("Page exceeded the redirect limit.");
}

export function reportError(error: unknown, parent?: AbortSignal): never {
	if (parent?.aborted) throw parent.reason;
	if (error instanceof Error && error.name === "TimeoutError") throw new WebError("Web request timed out.");
	if (error instanceof WebError) throw error;
	throw new WebError("Web request failed. Check connectivity and retry.");
}
