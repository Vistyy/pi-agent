import { describe, it, expect } from "vitest";
import { fetchPage } from "../src/fetch.ts";
import { publicUrl, readPublicPage } from "../src/network.ts";

const signal = () => AbortSignal.timeout(1_000);
const page = (text: string, type = "text/plain") => ({ url: "https://example.com/page", type, text });
const fetchInput = { url: "https://example.com/page", offset: 0, maxChars: 6_000 };

describe("page reader", () => {
	it("extracts the main text without navigation or scripts", async () => {
		const result = await fetchPage(fetchInput, undefined, async () => page('<html><head><title>Public guide</title></head><body><nav>Navigation junk</nav><main><h1>Public guide</h1><p>The security policy requires signed releases.</p></main><script>SECRET_SCRIPT</script></body></html>', "text/html"));
		expect(result.content[0].text).toContain("The security policy requires signed releases.");
		expect(result.content[0].text).not.toContain("Navigation junk");
		expect(result.content[0].text).not.toContain("SECRET_SCRIPT");
		expect(result.details.title).toBe("Public guide");
	});
	it("bounds title metadata as well as page text", async () => {
		const result = await fetchPage(fetchInput, undefined, async () => page(`<html><head><title>${"x".repeat(500)}</title></head><body>Readable text</body></html>`, "text/html"));
		expect(result.details.title).toBe("x".repeat(200));
		expect(result.content[0].text.split("\n\n")[1]).toBe("Readable text");
	});
	it("reads minified HTML with omitted head and body tags", async () => {
		const result = await fetchPage(fetchInput, undefined, async () => page('<!doctype html><html><meta charset=utf-8><title>Public API guide</title><nav>Navigation junk</nav><div>File system methods read and write files.</div></html>', "text/html"));
		expect(result.details.title).toBe("Public API guide");
		expect(result.content[0].text).toContain("File system methods read and write files.");
		expect(result.content[0].text).not.toContain("Navigation junk");
	});
	it("continues Unicode text by URL and offset, with each call reading anew", async () => {
		let calls = 0;
		const read = async () => { calls++; return page("😀".repeat(2_000) + "END"); };
		const first = await fetchPage({ ...fetchInput, maxChars: 1_000 }, undefined, read);
		const second = await fetchPage({ ...fetchInput, offset: 1_000, maxChars: 1_000 }, undefined, read);
		const third = await fetchPage({ ...fetchInput, offset: 2_000, maxChars: 1_000 }, undefined, read);
		expect(first.content[0].text.split("\n\n")[1]).toBe("😀".repeat(1_000));
		expect(second.content[0].text.split("\n\n")[1]).toBe("😀".repeat(1_000));
		expect(third.content[0].text.split("\n\n")[1]).toBe("END");
		expect(first.details.nextOffset).toBe(1_000);
		expect(second.details.nextOffset).toBe(2_000);
		expect(third.details.complete).toBe(true);
		expect(calls).toBe(3);
	});
	it("preserves source indentation and maps GitHub blob URLs to raw text", async () => {
		const result = await fetchPage({ ...fetchInput, url: "https://github.com/o/r/blob/main/a.ts" }, undefined, async url => {
			expect(url).toBe("https://raw.githubusercontent.com/o/r/main/a.ts");
			return { url, type: "text/plain", text: "function x() {\n\treturn 1;\n}" };
		});
		expect(result.content[0].text.split("\n\n")[1]).toBe("function x() {\n\treturn 1;\n}");
	});
	it("returns JSON as source text", async () => {
		const result = await fetchPage(fetchInput, undefined, async () => page('{"value":1}', "application/json"));
		expect(result.content[0].text.split("\n\n")[1]).toBe('{"value":1}');
	});
	it("reports empty, binary and unsupported pages and out-of-range offsets", async () => {
		await expect(fetchPage(fetchInput, undefined, async () => page(""))).rejects.toThrow("no readable text");
		await expect(fetchPage(fetchInput, undefined, async () => page("\x00bad"))).rejects.toThrow("binary data");
		await expect(fetchPage(fetchInput, undefined, async () => page("%PDF", "application/pdf"))).rejects.toThrow("Unsupported page type");
		await expect(fetchPage({ ...fetchInput, offset: 10 }, undefined, async () => page("short"))).rejects.toThrow("offset exceeds");
	});
});

describe("public network boundary", () => {
	it.each(["http://127.0.0.1", "http://[::1]", "http://[::ffff:7f00:1]", "http://10.0.0.1", "http://service.internal", "file:///etc/passwd", "https://u:p@example.com"])("rejects unsafe URL %s", url => expect(() => publicUrl(url)).toThrow());
	it("accepts a public URL and strips its fragment", () => expect(publicUrl("https://example.com/page#heading")).toBe("https://example.com/page"));
	it("rejects private DNS answers and bounds stalled resolution", async () => {
		await expect(readPublicPage("https://example.com", signal(), async () => ["93.184.216.34", "10.1.1.1"])).rejects.toThrow("private network address");
		await expect(readPublicPage("https://example.com", AbortSignal.timeout(20), async () => new Promise(() => {}))).rejects.toThrow();
	});
});
