#!/usr/bin/env bash
set -euo pipefail
[[ -f "${HUNK_PI_INBOX:-}" ]] || { echo "Run this from an interactive Pi session with Hunk review loaded." >&2; exit 1; }
bridge=$(cd "$(dirname "$0")/../../extensions/hunk-review" && pwd)/hunk-extension.ts
binary=$(command -v hunk)

open_tab() {
	local cwd=$1 label=$2 subcommand=$3
	shift 3
	local pane
	pane=$(herdr tab create --no-focus --label "$label" --cwd "$cwd" | jq -r .result.root_pane.pane_id)
	herdr pane run "$pane" "env PATH=$(printf %q "$PATH") HUNK_PI_INBOX=$(printf %q "$HUNK_PI_INBOX") $(printf '%q ' "$binary" "$subcommand" --extension "$bridge" "$@"); exit" >/dev/null
}

if [ "${1:-}" != "--repos" ]; then
	repo=$(cd "$1" && git rev-parse --show-toplevel)
	shift
	if hunk session get --repo "$repo" >/dev/null 2>&1; then
		echo "A Hunk review of $repo is already open. Close it first." >&2
		exit 1
	fi
	open_tab "$repo" "review $(basename "$repo")" diff "$@"
	for _ in $(seq 50); do
		hunk session get --repo "$repo" >/dev/null 2>&1 && exec hunk session review --repo "$repo" --json
		sleep 0.2
	done
	echo "Hunk did not register a session for $repo." >&2
	exit 1
fi

shift
patch=$(mktemp "$(dirname "$HUNK_PI_INBOX")/review-XXXXXX")
for spec in "$@"; do
	repo=$(cd "${spec%%:*}" && git rev-parse --show-toplevel)
	name=$(basename "$repo")
	prefix=(--no-color -U10 --src-prefix="a/$name/" --dst-prefix="b/$name/")
	if [[ "$spec" == *:* ]]; then
		git -C "$repo" diff "${prefix[@]}" "${spec#*:}" >>"$patch"
	else
		git -C "$repo" diff "${prefix[@]}" HEAD >>"$patch"
		git -C "$repo" ls-files --others --exclude-standard -z | while IFS= read -r -d '' file; do
			git -C "$repo" diff --no-index "${prefix[@]}" /dev/null "$file" >>"$patch" || [[ $? == 1 ]]
		done
	fi
done

open_tab "$(dirname "$patch")" "review $# repos" patch "$patch"
for _ in $(seq 50); do
	session=$(hunk session list --json | jq -r --arg title "Patch review: $(basename "$patch")" '.sessions[] | select(.title == $title) | .sessionId')
	if [ -n "$session" ]; then
		echo "Session: $session"
		exec hunk session review "$session" --json
	fi
	sleep 0.2
done
echo "Hunk did not register a session for $patch." >&2
exit 1
