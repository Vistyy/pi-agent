# Personal web access for Pi

`web_search({query})` uses the existing personal `EXA_API_KEY`. It requests one cited answer and falls back once to compact search results for an unusable or retryable answer. It does not send the conversation or workspace.

## Read a page

```typescript
web_fetch({ url: "https://nodejs.org/en/blog/release/v26.10.0" })
web_fetch({ url: "https://example.com/guide", offset: 6000, maxChars: 12000 })
```

`offset` defaults to 0. `maxChars` defaults to 6000 and accepts 1000-30000. Both optional fields accept `null` as the default. Offsets and limits count Unicode code points, not bytes.

The result includes the requested text slice, final URL, optional title, character range, and a continuation instruction when truncated. `maxChars` caps the page text, not the short metadata heading. Repeat the same URL with the returned `nextOffset` to continue. Each call fetches the page again, so a changing page can have different text between reads. There is no page cache or opaque reference to coordinate.

HTML is parsed locally. The reader removes scripts and navigation elements, then extracts text from the main element, an article, or the body. It does not execute scripts. This is a readable representation, not a complete browser rendering. Text, Markdown, JSON, XML, and JavaScript source are returned as text. GitHub blob URLs are mapped to raw source.

JavaScript-only pages, authenticated pages, PDFs, binary files, and bot-protected pages are not supported. JSON is returned as source text. GitHub Contents API base64 payloads are not decoded; use a blob or raw URL to read a file. Local keyword selection and the old `contentRef` continuation mode are not supported.

## Network boundaries

Page requests use Node's HTTP client. They carry no Copilot credentials, GitHub credentials, or cookies. The reader rejects credentials in URLs and local or private destinations. It validates DNS answers, pins those answers into the actual connection, and revalidates every redirect. Gzip, deflate, and Brotli responses are decoded within a 2 MB response limit. Fetches have a 20-second deadline, including DNS and response reading.

A direct page request discloses its URL and ordinary connection information to the destination website. It does not send the page through a separate AI or extraction service.

Run `pnpm install --frozen-lockfile`, `pnpm test` and `pnpm run typecheck` from this directory.
