import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const NOTE = "[Sent while you were working. Handle this, then continue the earlier work unless this message changes or cancels it.]";

export default function steerNote(pi: ExtensionAPI) {
	pi.on("input", (event) => {
		if (event.streamingBehavior !== "steer" || event.source !== "interactive") return { action: "continue" };
		return { action: "transform", text: `${event.text}\n\n${NOTE}`, images: event.images };
	});
}
