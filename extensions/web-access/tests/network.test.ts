import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventEmitter } from "node:events";
import { IncomingMessage, type IncomingHttpHeaders, type RequestOptions } from "node:http";
import { Socket } from "node:net";
import { gzipSync, deflateSync, brotliCompressSync } from "node:zlib";
import { readPublicPage } from "../src/network.ts";

const transport = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("node:http", async importOriginal => ({ ...await importOriginal<typeof import("node:http")>(), get: transport.get }));
vi.mock("node:https", async importOriginal => ({ ...await importOriginal<typeof import("node:https")>(), get: transport.get }));

type Reply = { status?: number; headers?: IncomingHttpHeaders; body?: string | Buffer; stalled?: boolean };
const requests: { url: string; options: RequestOptions }[] = [];
const replies: Reply[] = [];
const dns = async () => ["93.184.216.34"];
const signal = () => AbortSignal.timeout(1_000);

beforeEach(() => {
	requests.length = 0;
	replies.length = 0;
	transport.get.mockImplementation((url: string, options: RequestOptions, accept: (response: IncomingMessage) => void) => {
		requests.push({ url, options });
		const reply = replies.shift();
		if (!reply) throw new Error("Missing HTTP fixture response");
		const response = new IncomingMessage(new Socket());
		response.statusCode = reply.status ?? 200;
		response.headers = { "content-type": "text/plain", ...reply.headers };
		const abort = () => response.destroy(new Error("request aborted"));
		options.signal?.addEventListener("abort", abort, { once: true });
		response.once("close", () => options.signal?.removeEventListener("abort", abort));
		accept(response);
		response.push(Buffer.isBuffer(reply.body) ? reply.body : Buffer.from(reply.body ?? ""));
		if (!reply.stalled) response.push(null);
		return new EventEmitter();
	});
});

describe("native public HTTP reader", () => {
	it("returns the page and pins validated DNS answers without credentials or connection reuse", async () => {
		replies.push({ body: "Verified public text" });
		await expect(readPublicPage("https://example.com/page", signal(), dns)).resolves.toEqual({ url: "https://example.com/page", type: "text/plain", text: "Verified public text" });
		expect(requests).toHaveLength(1);
		const request = requests[0];
		expect(request.url).toBe("https://example.com/page");
		expect(request.options.agent).toBe(false);
		expect(request.options.headers).toEqual({ accept: "text/html, text/plain, application/json", "accept-encoding": "gzip, deflate, br" });
		const lookup = request.options.lookup;
		if (!lookup) throw new Error("The request did not pin its DNS lookup.");
		lookup("example.com", { all: true }, (error, addresses) => {
			expect(error).toBeNull();
			expect(addresses).toEqual([{ address: "93.184.216.34", family: 4 }]);
		});
	});
	it("follows public redirects and revalidates the destination before requesting it", async () => {
		replies.push({ status: 302, headers: { location: "https://other.example/guide" } }, { body: "Redirected public text" });
		const page = await readPublicPage("https://example.com", signal(), dns);
		expect(page.text).toBe("Redirected public text");
		expect(page.url).toBe("https://other.example/guide");
		expect(requests.map(request => request.url)).toEqual(["https://example.com/", "https://other.example/guide"]);
		replies.push({ status: 302, headers: { location: "http://169.254.169.254/metadata" } });
		await expect(readPublicPage("https://example.com", signal(), dns)).rejects.toThrow("private network URLs");
		expect(requests).toHaveLength(3);
	});
	it.each([
		["gzip", gzipSync("Compressed public text")],
		["deflate", deflateSync("Compressed public text")],
		["br", brotliCompressSync("Compressed public text")],
	])("decodes %s page content", async (encoding, body) => {
		replies.push({ headers: { "content-encoding": String(encoding) }, body });
		expect((await readPublicPage("https://example.com", signal(), dns)).text).toBe("Compressed public text");
	});
	it("rejects HTTP failures, missing redirect locations, oversized bodies and invalid UTF-8", async () => {
		replies.push({ status: 403 });
		await expect(readPublicPage("https://example.com", signal(), dns)).rejects.toThrow("HTTP 403");
		replies.push({ status: 302 });
		await expect(readPublicPage("https://example.com", signal(), dns)).rejects.toThrow("without a location");
		replies.push({ body: "x".repeat(2_000_001) });
		await expect(readPublicPage("https://example.com", signal(), dns)).rejects.toThrow("too large");
		replies.push({ headers: { "content-encoding": "gzip" }, body: gzipSync("x".repeat(2_000_001)) });
		await expect(readPublicPage("https://example.com", signal(), dns)).rejects.toThrow("too large");
		replies.push({ body: Buffer.from([0xff]) });
		await expect(readPublicPage("https://example.com", signal(), dns)).rejects.toThrow();
	});
	it("stops a stalled body on cancellation", async () => {
		replies.push({ body: "partial", stalled: true });
		await expect(readPublicPage("https://example.com", AbortSignal.timeout(20), dns)).rejects.toThrow();
	});
	it("rejects a hostname with any private DNS answer before connecting", async () => {
		await expect(readPublicPage("https://example.com", signal(), async () => ["93.184.216.34", "127.0.0.1"])).rejects.toThrow("private network address");
		expect(requests).toEqual([]);
	});
});
