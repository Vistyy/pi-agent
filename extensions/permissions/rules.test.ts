import assert from "node:assert/strict";
import test from "node:test";

import { checkCommand, checkTool } from "./rules.ts";

const home = "/Users/me";
const cwd = "/Users/me/projects/app";
const action = (command: string) => checkCommand(command, home, cwd).action;

test("blocks commands that destroy the machine or the workspace", () => {
	for (const command of [
		"rm -rf ~",
		"rm -rf ~/",
		"rm -rf $HOME/*",
		'rm -fr "${HOME}"',
		"rm -r /",
		"rm -rf /Users",
		"rm -rf ~/projects",
		"rm -rf ~/.pi",
		"rm -rf .",
		"rm -rf ..",
		"cd /tmp && rm -rf ~/.ssh",
		"chmod -R 777 ~",
		"sudo rm -rf ~",
		"sudo -n -u root -- mkfs.ext4 /dev/example",
		"diskutil eraseDisk APFS x disk2",
		"dd if=x.img of=/dev/disk2",
	]) assert.equal(action(command), "block", command);
});

test("allows ordinary deletions", () => {
	for (const command of ["rm -rf node_modules", "rm -rf /tmp/scratch", "rm -rf ~/projects/app/dist", "rm ~/notes.txt", "rm -rf $DIR"]) assert.equal(action(command), "allow", command);
});

test("asks before actions other people see or that are hard to undo", () => {
	for (const command of [
		"git push --force origin main",
		"git push -f",
		"git push origin +main",
		"gh pr comment 12 --body hi",
		"gh-axi pr merge 12",
		"gh issue create --repo octocat/hello-world --title test --body test",
		"gh-axi issue comment 3 --body x",
		"gh issue close 11751 --repo octocat/Hello-World",
		"gh repo delete o/r --yes",
		"gh repo edit --visibility public",
		"gh release create v1.0.0",
		"gh api -X POST repos/o/r/pulls/1/reviews --input r.json",
		"gh api graphql -f query='mutation{resolveReviewThread(input:{threadId:\"x\"}){thread{isResolved}}}'",
		"terraform apply",
		"kubectl delete pod x",
		"az pipelines run --name x",
		"az aks command invoke -g rg -n aks --command 'kubectl get pods'",
		"az devops invoke --area build --resource builds --http-method PATCH",
		"az rest --method put --url https://management.azure.com/x",
		"az rest --method post --url https://management.azure.com/x/restart",
	]) assert.equal(action(command), "ask", command);
});

test("allows reads, queries and help", () => {
	for (const command of [
		"sudo -n id -u",
		"sudo nixos-rebuild switch",
		"git push origin feature-f",
		"gh pr view 12",
		"gh issue view 3",
		"gh issue list --repo o/r",
		"gh repo view o/r",
		"gh repo clone o/r",
		"gh release list",
		"gh api repos/o/r/pulls/1",
		"gh api graphql -f query='{viewer{login}}'",
		"az rest --resource x --url https://dev.azure.com/o/p/_apis/build/builds/1",
		"az rest --method post --url 'https://api.applicationinsights.io/v1/apps/x/query' --body '{}'",
		"az servicebus queue list --namespace-name x",
		"az pipelines runs list --top 5",
		"az devops invoke --area build --resource timeline",
		"az pipelines run --help",
		'az monitor app-insights query --app x --analytics-query "requests | where name has \'set\' | take 5"',
	]) assert.equal(action(command), "allow", command);
});

test("asks before deployment approvals and GitHub writes", () => {
 for (const command of ["az rest -m patch --url https://dev.azure.com/o/p/_apis/pipelines/approvals", "gh-axi api POST repos/o/r/pulls/1/reviews --input r.json", "gh-axi pr create"]) assert.equal(action(command), "ask");
});

test("asks before Atlassian writes only", () => {
	assert.equal(checkTool("mcp__atlassian__createJiraIssue").action, "ask");
	assert.equal(checkTool("mcp__atlassian__editJiraIssue").action, "ask");
	assert.equal(checkTool("mcp__atlassian__getJiraIssue").action, "allow");
	assert.equal(checkTool("mcp__atlassian__searchJiraIssuesUsingJql").action, "allow");
	assert.equal(checkTool("bash").action, "allow");
});
