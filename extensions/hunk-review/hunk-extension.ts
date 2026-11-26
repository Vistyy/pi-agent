import { appendFileSync } from "node:fs";

type Note = { id: string; filePath?: string; line?: number; side?: string; body?: string; parentId?: string };

export default function piInbox(hunk: any) {
	const inbox = process.env.HUNK_PI_INBOX;
	if (!inbox) return;
	const write = (event: Record<string, unknown>) => appendFileSync(inbox, `${JSON.stringify({ ...event, pid: process.pid })}\n`);

	hunk.on("startup", () => write({ type: "open" }));
	hunk.on("note_created", ({ note }: { note: Note }) =>
		write({ type: "note", id: note.id, file: note.filePath, line: note.line, side: note.side, body: note.body, replyTo: note.parentId }),
	);
	hunk.on("note_changed", ({ kind, note }: { kind: string; note: { id: string; source: string; summary: string } }) => {
		if (note.source === "user" && kind === "updated") write({ type: "edit", id: note.id, body: note.summary });
	});
	hunk.on("shutdown", () => write({ type: "close" }));
}
