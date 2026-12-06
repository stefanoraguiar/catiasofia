import { treeEntries, type FileChange } from "@/lib/git-tree"
import { isGithubConflict } from "@/lib/github-result"

export type GitDataResponse = {
  ok: boolean
  status: number
  json: () => Promise<unknown>
  text: () => Promise<string>
}

type GitDataRequest = {
  method?: string
  body?: string
}

/**
 * One Git Data API commit: blobs for new bytes, a tree that also deletes
 * paths whose sha is null, then a commit and a non-forced ref update.
 */
export async function runGitDataCommit(input: {
  repo: string
  branch: string
  message: string
  changes: FileChange[]
  request: (pathname: string, init?: GitDataRequest) => Promise<GitDataResponse>
}): Promise<{ ok: true } | { status: number; message: string }> {
  if (input.changes.length === 0) return { ok: true }
  const refResponse = await input.request(`/repos/${input.repo}/git/ref/heads/${encodeURIComponent(input.branch)}`)
  if (!refResponse.ok) return { status: refResponse.status, message: "error" }
  const ref = (await refResponse.json()) as { object: { sha: string } }
  const parent = ref.object.sha
  const parentResponse = await input.request(`/repos/${input.repo}/git/commits/${parent}`)
  if (!parentResponse.ok) return { status: parentResponse.status, message: "error" }
  const parentCommit = (await parentResponse.json()) as { tree: { sha: string } }
  const blobShas = new Map<string, string>()
  for (const change of input.changes) {
    if (!change.bytes) continue
    const blobResponse = await input.request(`/repos/${input.repo}/git/blobs`, {
      method: "POST",
      body: JSON.stringify({ content: change.bytes.toString("base64"), encoding: "base64" }),
    })
    if (!blobResponse.ok) return { status: blobResponse.status, message: "error" }
    const blob = (await blobResponse.json()) as { sha: string }
    blobShas.set(change.path, blob.sha)
  }
  const treeResponse = await input.request(`/repos/${input.repo}/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: parentCommit.tree.sha,
      tree: treeEntries(input.changes, (filePath) => blobShas.get(filePath) ?? ""),
    }),
  })
  if (!treeResponse.ok) return { status: treeResponse.status, message: "error" }
  const tree = (await treeResponse.json()) as { sha: string }
  const commitResponse = await input.request(`/repos/${input.repo}/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: input.message, tree: tree.sha, parents: [parent] }),
  })
  if (!commitResponse.ok) return { status: commitResponse.status, message: "error" }
  const commit = (await commitResponse.json()) as { sha: string }
  const update = await input.request(`/repos/${input.repo}/git/refs/heads/${encodeURIComponent(input.branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  })
  const updateBody = await update.text()
  if (isGithubConflict(update.status, updateBody) || update.status === 422) {
    return { status: update.status, message: "conflict" }
  }
  if (!update.ok) return { status: update.status, message: "error" }
  return { ok: true }
}
