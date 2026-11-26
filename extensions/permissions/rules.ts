import { dirname, resolve } from "node:path";

export type Verdict =
	| { action: "allow" }
	| { action: "block"; reason: string }
	| { action: "ask"; reason: string };

const ask = (reason: string): Verdict => ({ action: "ask", reason });
const block = (reason: string): Verdict => ({ action: "block", reason });

function segments(command: string) {
	const parts: string[] = [];
	let current = "";
	let quote: string | undefined;
	for (let index = 0; index < command.length; index++) {
		const char = command[index];
		if (quote) {
			if (char === quote) quote = undefined;
			else if (char === "\\" && quote === '"') current += command[index++];
		} else if (char === '"' || char === "'") quote = char;
		else if (char === "\n" || char === ";" || char === "|" || (char === "&" && command[index + 1] === "&")) {
			parts.push(current);
			current = "";
			if (command[index + 1] === char) index++;
			continue;
		}
		current += char;
	}
	return [...parts, current].map((part) => part.trim()).filter(Boolean);
}
const words = (segment: string) => (segment.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((word) => word.replace(/^["']|["']$/g, ""));

function protectedTarget(word: string, home: string, cwd: string) {
	if (/\$(?!HOME\b|\{HOME\})/.test(word)) return false;
	const expanded = word.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, home).replace(/(\/\*?|\/\.)+$/, "") || "/";
	const target = resolve(cwd, expanded);
	const contains = (path: string) => target === path || path.startsWith(target === "/" ? "/" : `${target}/`);
	return contains(home) || contains(cwd) || dirname(target) === home;
}

function destructive(segment: string, home: string, cwd: string): string | undefined {
	const args = words(segment);
	if (args[0]?.split("/").pop() === "sudo") {
		args.shift();
		while (args[0]?.startsWith("-")) {
			const option = args.shift();
			if (option === "--") break;
			if (option === "-u" || option === "--user" || option === "-g" || option === "--group") args.shift();
		}
	}
	const [command, ...rest] = args;
	const name = command?.split("/").pop();
	if (name === "mkfs" || name?.startsWith("mkfs.") || (name === "diskutil" && rest.some((word) => /^erase/i.test(word)))) return "Formatting disks is not allowed.";
	if (name === "dd" && rest.some((word) => word.startsWith("of=/dev/"))) return "Writing to disk devices is not allowed.";
	const recursive = rest.some((word) => /^-[a-zA-Z]*[rR]/.test(word) || word === "--recursive");
	if ((name === "rm" || name === "chmod" || name === "chown") && recursive) {
		const target = rest.find((word) => !word.startsWith("-") && protectedTarget(word, home, cwd));
		if (target) return `Recursive ${name} on ${target} is not allowed, because it covers the home folder, the working folder or a top-level home folder.`;
	}
	return undefined;
}

function azRest(segment: string): Verdict | undefined {
	if (!/\baz\s+rest\b/.test(segment)) return undefined;
	const method = segment.match(/(?:-m|--method)[\s=]+["']?(\w+)/i)?.[1]?.toLowerCase() ?? "get";
	const url = segment.match(/(?:--url|--uri|-u)[\s=]+(?:"([^"]+)"|'([^']+)'|(\S+))/)?.slice(1).find(Boolean) ?? "";
	const path = url.split("?")[0];
	if (method === "get" || method === "head" || method === "options") return { action: "allow" };
	if (method === "post" && /\/query$/.test(path)) return { action: "allow" };
	return ask(`Sends an Azure ${method.toUpperCase()} request.`);
}

const azWrites = new Set(["create", "delete", "update", "set", "purge", "import", "remove", "add", "start", "stop", "restart", "run", "queue", "approve", "send", "regenerate", "reset", "swap", "assign", "deploy", "invoke"]);

function checkSegment(segment: string, home: string, cwd: string): Verdict {
	const refusal = destructive(segment, home, cwd);
	if (refusal) return block(refusal);
	if (words(segment).some((word) => word === "--help" || word === "-h")) return { action: "allow" };
	const rest = azRest(segment);
	if (rest) return rest;
	if (/\bgit\s+push\b/.test(segment) && /\s(--force\S*|-f)\b|\s\+\S/.test(segment)) return ask("Force-pushes a branch.");
	if (/\bgh(-axi)?\s+pr\s+(create|edit|close|reopen|comment|review|merge)\b/.test(segment)) return ask("Posts to or merges a pull request on GitHub.");
	if (/\bgh(-axi)?\s+issue\s+(create|edit|comment|close|reopen|delete|transfer|lock|unlock|pin|unpin|develop)\b/.test(segment)) return ask("Changes an issue on GitHub.");
	if (/\bgh(-axi)?\s+repo\s+(create|delete|rename|edit|archive|unarchive|fork)\b/.test(segment)) return ask("Changes a repository on GitHub.");
	if (/\bgh(-axi)?\s+release\s+(create|delete|edit|upload|delete-asset)\b/.test(segment)) return ask("Changes a release on GitHub.");
	if (/\bgh(?:-axi)?\s+api\b/.test(segment)) {
		if (/\bgraphql\b/.test(segment)) return /\bmutation\b/.test(segment) ? ask("Changes data on GitHub.") : { action: "allow" };
		if (/\bgh-axi\s+api\s+(?:POST|PATCH|PUT|DELETE)\b/i.test(segment)) return ask("Changes data on GitHub.");
		if (/\s(-X|--method)[\s=]+(POST|PATCH|PUT|DELETE)\b|\s(-f|-F|--field|--raw-field|--input)\s/i.test(segment)) return ask("Changes data on GitHub.");
	}
	if (/\bterraform\s+(apply|destroy)\b/.test(segment)) return ask("Changes infrastructure with Terraform.");
	if (/\bkubectl\s+(apply|delete|patch|scale|rollout\s+restart)\b/.test(segment)) return ask("Changes a Kubernetes cluster.");
	if (/\baz\s+devops\s+invoke\b/.test(segment)) return /--http-method[\s=]+(?!GET\b)\w+/i.test(segment) ? ask("Changes data in Azure DevOps.") : { action: "allow" };
	const az = segment.match(/\baz((?:\s+[a-z][a-z-]*)+)/)?.[1].trim().split(/\s+/).at(-1);
	if (az && azWrites.has(az)) return ask("Changes an Azure resource.");
	return { action: "allow" };
}

export function checkCommand(command: string, home: string, cwd: string): Verdict {
	const verdicts = segments(command).map((segment) => checkSegment(segment, home, cwd));
	const blocked = verdicts.find((verdict) => verdict.action === "block");
	if (blocked) return blocked;
	const asked = verdicts.find((verdict) => verdict.action === "ask");
	if (asked) return asked;
	return { action: "allow" };
}

const atlassianReads = /^(get|search|list|fetch|lookup|discover|executeRead|atlassianUserInfo)/;

export function checkTool(toolName: string): Verdict {
	const atlassian = toolName.match(/^mcp__atlassian__(.+)$/);
	if (atlassian && !atlassianReads.test(atlassian[1])) return ask("Changes Jira or Confluence.");
	return { action: "allow" };
}
