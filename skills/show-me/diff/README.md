# Build a reviewable Git diff

`render.mjs` writes one HTML file. The same viewer provides a collapsible, filterable folder tree, unified and side-by-side diffs, per-file Viewed progress, `j`/`k`/`v`/`/` keyboard navigation, keyboard-accessible line comments, and the raw patch. Give it a walkthrough (`--story`) to unlock **Walkthrough**, **Split** (walkthrough alongside the diff), and **Full diff** views. You author the explanation and concerns, not the diff controls.

## Run

Set `viewer` to this directory. The builder needs Git, Node and the locked `@pierre/diffs` dependency. Once per checkout, run `npm ci --prefix "$viewer" --ignore-scripts --no-audit --no-fund`. No CDN or network connection is needed to render or read the result after installation.

```sh
node "$viewer/render.mjs" --repo "$repo" --base "$base" --head "$head" \
  --story "$work/story.html" --notes "$work/notes.json" > "$work/index.html"
```

`--story` and `--notes` are optional. Supply a trusted HTML **fragment** for the story. It can contain its own interactions. The viewer supplies the page, tabs, file summaries, source navigation and comment form. Open the finished page through Lavish to send comments; standalone HTML is read-only.

For a working tree, omit `--head`. `--base` defaults to `HEAD`. Paths after `--` are Git pathspecs relative to the repository root:

```sh
node "$viewer/render.mjs" --repo "$repo" -- src/ tests/ > "$work/index.html"
```

Build outside the reviewed tree. A working-tree comparison includes tracked changes **and nonignored untracked files** in scope. Review the paths before hosting it. The builder reads Git without staging, committing, or publishing. Each line comment identifies its path, side and line; the anchor also identifies the exact captured patch, even for an uncommitted comparison.

## Point to code

Each note names a path as it appeared on that side of the change, including the old name after a rename. A note outside the captured hunks fails the build.

```json
[{"path":"src/indicator.rs","side":"new","line":51,"text":"A failed read is not an all-clear signal."}]
```

Use a normal button to go from the story to a file or line. To show a few lines in the story, reference the same diff rather than copying the code. `new` is the default side; use `old` for deletions.

```html
<button type="button" data-diff-path="src/indicator.rs" data-diff-side="new" data-diff-line="51">Read the error branch</button>
<div data-diff-excerpt="src/indicator.rs" data-side="new" data-first="48" data-last="59"></div>
```

The viewer shows hunks, not unchanged file contents outside the patch. Binary and metadata-only changes have file-level notes. Small raster images get a preview; other binaries remain in the raw Git patch. Text hunks and paths must be UTF-8. Run `node --test "$viewer"/*.test.mjs` to check Git capture, note validation and source navigation. The browser check needs `chromium` on PATH, or `CHROMIUM` set to its executable.
