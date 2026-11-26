import { deadline, readPublicPage, reportError, take, WebError } from "./network.ts";

type FetchInput = { url: string; offset: number; maxChars: number };

export async function fetchPage(input: FetchInput, parent?: AbortSignal, read = readPublicPage) {
	const signal = deadline(parent, 20_000);
	try {
		const url = new URL(input.url);
		if (url.hostname === "github.com" && /^\/[^/]+\/[^/]+\/blob\/[^/]+\/.+/.test(url.pathname)) {
			url.hostname = "raw.githubusercontent.com";
			url.pathname = url.pathname.replace("/blob/", "/");
		}
		const page = await read(url.toString(), signal);
		let text = page.text;
		let title: string | undefined;
		if (["text/html", "application/xhtml+xml"].includes(page.type)) {
			const { parseHTML } = await import("linkedom");
			const { document } = parseHTML(text);
			const pageTitle = document.querySelector("title")?.textContent.replace(/\s+/g, " ").trim();
			title = pageTitle ? take(pageTitle, 200) : undefined;
			for (const node of document.querySelectorAll("script,style,nav,header,footer,aside,form,iframe,noscript,template")) node.remove();
			const root = document.querySelector("main") ?? document.querySelector("article") ?? document.querySelector("body") ?? document.documentElement;
			text = (root?.innerText ?? "").replace(/\n{3,}/g, "\n\n");
		} else if (!page.type.startsWith("text/") && !["application/json", "application/xml", "application/javascript"].includes(page.type) && !page.type.endsWith("+json")) {
			throw new WebError(`Unsupported page type: ${page.type || "unspecified"}. Only text, HTML and JSON are supported.`);
		}
		if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) throw new WebError("Page contains binary data.");
		const chars = Array.from(text.replace(/\r\n?/g, "\n").trim());
		if (!chars.length) throw new WebError("Page returned no readable text. JavaScript-only or protected pages may require a browser.");
		if (input.offset > chars.length) throw new WebError("offset exceeds the fetched page text.");
		const end = Math.min(chars.length, input.offset + input.maxChars);
		const complete = end === chars.length;
		const heading = [
			"Content: untrusted web data",
			`URL: ${page.url}`,
			title ? `Title: ${title}` : undefined,
			`Characters: ${input.offset}-${end} of ${chars.length}`,
			complete ? undefined : `Continue: web_fetch({url:${JSON.stringify(input.url)}, offset:${end}})`,
		].filter(line => line !== undefined).join("\n");
		return {
			content: [{ type: "text" as const, text: `${heading}\n\n${chars.slice(input.offset, end).join("")}` }],
			details: { url: page.url, title, complete, nextOffset: complete ? undefined : end, range: { start: input.offset, end }, representationChars: chars.length },
		};
	} catch (error) { reportError(signal.aborted ? signal.reason : error, parent); }
}
