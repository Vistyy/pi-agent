# Inspect GitHub feedback and create a pending review

Use this reference when checking existing GitHub review discussions or when the user asks to save approved comments as a pending review. It does not authorize submitting a review or changing existing threads.

## Read thread state separately from code

Use installed `gh-axi` for supported GitHub operations. Inspect `gh-axi api --help` before using its flags. Authenticate as the intended account and set shell variables `owner`, `repo`, and `pr` for the selected pull request.

This GraphQL query is read-only despite using HTTP POST:

```bash
query='query($owner: String!, $name: String!, $number: Int!, $after: String) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      baseRefOid
      headRefOid
      reviewThreads(first: 100, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          isResolved
          isOutdated
          comments(first: 100) {
            pageInfo { hasNextPage endCursor }
            nodes {
              author { login }
              body
              path
              line
              url
            }
          }
        }
      }
    }
  }
}'
gh-axi api POST graphql \
  --field query="$query" \
  --field owner="$owner" \
  --field name="$repo" \
  --field number="$pr" \
  --full
```

Check for GraphQL errors and confirm the returned revisions. `baseRefOid` is the target branch tip, not necessarily the merge base used for the PR diff. If `reviewThreads.pageInfo.hasNextPage` is true, repeat the query with `--field after="$endCursor"`, using that connection's returned cursor. Continue until it is false. If a thread's comments have another page, fetch that thread through `node(id: $id) { ... on PullRequestReviewThread { comments(first: 100, after: $after) { ... } } }` with its comment cursor. Read the full relevant discussion rather than treating the first page as complete.

Keep these facts separate:

- `isResolved` describes the GitHub thread's resolution status.
- The comments show whether anyone replied and what they said.
- The current source and verification show whether the concern was addressed, remains valid, or was based on a mistaken assumption.

A resolved thread can still describe unchanged code. Unchanged code or no author reply does not establish that the thread is unresolved or that the author deliberately ignored it. If intent or correctness remains uncertain, ask about that uncertainty rather than the author's motives.

## Save approved comments without publishing them

1. Confirm that the user requested a pending review and approved the target PR, the exact text of every comment and review body, and the file, line and side for each inline comment. Approval to prepare drafts locally is not approval to save them on GitHub.
2. Recheck the PR's current base and head. Reassess the comments and their diff anchors if either changed. Get fresh approval if the target PR, text or anchors change. Confirm the authenticated account with `gh-axi api user --jq .login`.
3. List reviews with `gh-axi api "repos/$owner/$repo/pulls/$pr/reviews" --paginate --full`. Check for an existing pending review by that account. Do not replace or append to it without approval of that scope.
4. Prepare a local JSON request file containing `commit_id` set to the reviewed head and a `comments` array. Each comment contains its approved `body`, `path`, and the appropriate diff `line` and `side`. Add `start_line` and `start_side` only for an intentional range. Keep any review body within the parent skill's inline-only rule.
5. Omit the `event` field entirely. Supplying `COMMENT`, `APPROVE`, or `REQUEST_CHANGES` submits the review instead of leaving it pending.
6. Create the pending review once, using the approved JSON file:

   ```bash
   gh-axi api POST "repos/$owner/$repo/pulls/$pr/reviews" \
     --input /absolute/path/to/review.json \
     --jq '{id, state, user: .user.login, commit_id, html_url}'
   ```

7. Record the returned review ID as `review_id`. Read that exact review and its comments back:

   ```bash
   gh-axi api "repos/$owner/$repo/pulls/$pr/reviews/$review_id" \
     --jq '{id, state, user: .user.login, submitted_at, commit_id}'
   gh-axi api "repos/$owner/$repo/pulls/$pr/reviews/$review_id/comments" \
     --paginate --full
   ```

8. Verify `state` is `PENDING`, `submitted_at` is null, and the author and commit match the approved target. Compare every comment's body, path, and diff anchor with the approved request. A matching count alone is not enough.

Pending comments can omit `line` in the REST readback. Inspect `position` and `diff_hunk` against the reviewed diff instead. `position` counts within the diff, not source-file line numbers. Do not replace a correct anchor merely because `line` is absent. A general GraphQL review list can omit the pending review, so verify through its returned REST review ID rather than assuming it is the last listed review.

If creation fails or times out, inspect reviews before retrying because the request may have succeeded. Leave the review pending for the user. Do not call the review's `events` endpoint, resolve threads, or create a second review as a verification step.

The request file is a local verification artifact. Keep it through readback comparison; do not commit it or delete unrelated temporary files.

GitHub documents the optional `event` field in the create-review endpoint:

https://docs.github.com/en/rest/pulls/reviews#create-a-review-for-a-pull-request
