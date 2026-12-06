import assert from "node:assert/strict"
import test from "node:test"
import { runGitDataCommit, type GitDataResponse } from "./github-commit"
import type { FileChange } from "./git-tree"

type Call = { path: string; method?: string; body?: { [key: string]: unknown } }

function json(status: number, data: unknown, text = ""): GitDataResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
    text: async () => text || JSON.stringify(data),
  }
}

test("one commit writes blobs, deletes with sha null, and updates the ref without force", async () => {
  const calls: Call[] = []
  let blobs = 0
  const changes: FileChange[] = [
    { path: "content/events/retiro.json", bytes: Buffer.from("{\"title\":\"Retiro\"}") },
    { path: "public/events/retiro/nova.jpg", bytes: Buffer.from("nova") },
    { path: "public/events/retiro/antiga.jpg", bytes: null },
  ]
  const result = await runGitDataCommit({
    repo: "owner/repo",
    branch: "main",
    message: "Atualizar evento: Retiro",
    changes,
    request: async (pathname, init) => {
      const body = init?.body ? JSON.parse(init.body) as Call["body"] : undefined
      calls.push({ path: pathname, method: init?.method, body })
      if (pathname.endsWith("/git/ref/heads/main") && !init?.method) return json(200, { object: { sha: "parent-sha" } })
      if (pathname.endsWith("/git/commits/parent-sha")) return json(200, { tree: { sha: "base-tree" } })
      if (pathname.endsWith("/git/blobs")) {
        blobs += 1
        assert.equal(body?.encoding, "base64")
        return json(201, { sha: `blob-${blobs}` })
      }
      if (pathname.endsWith("/git/trees")) return json(201, { sha: "new-tree" })
      if (pathname.endsWith("/git/commits")) return json(201, { sha: "new-commit" })
      if (pathname.endsWith("/git/refs/heads/main")) return json(200, {})
      throw new Error(`unexpected ${pathname}`)
    },
  })

  assert.deepEqual(result, { ok: true })
  assert.equal(calls.filter((call) => call.path.endsWith("/git/blobs")).length, 2)
  const tree = calls.find((call) => call.path.endsWith("/git/trees"))
  assert.equal(tree?.body?.base_tree, "base-tree")
  assert.deepEqual(tree?.body?.tree, [
    { path: "content/events/retiro.json", mode: "100644", type: "blob", sha: "blob-1" },
    { path: "public/events/retiro/nova.jpg", mode: "100644", type: "blob", sha: "blob-2" },
    { path: "public/events/retiro/antiga.jpg", mode: "100644", type: "blob", sha: null },
  ])
  const commit = calls.find((call) => call.path.endsWith("/git/commits") && call.method === "POST")
  assert.deepEqual(commit?.body?.parents, ["parent-sha"])
  assert.equal(commit?.body?.tree, "new-tree")
  const update = calls.find((call) => call.method === "PATCH")
  assert.deepEqual(update?.body, { sha: "new-commit", force: false })
})

test("a rejected ref update stays a conflict and does not look like success", async () => {
  const result = await runGitDataCommit({
    repo: "owner/repo",
    branch: "main",
    message: "Apagar evento",
    changes: [{ path: "content/events/retiro.json", bytes: null }],
    request: async (pathname, init) => {
      if (pathname.endsWith("/git/ref/heads/main") && !init?.method) return json(200, { object: { sha: "parent-sha" } })
      if (pathname.endsWith("/git/commits/parent-sha")) return json(200, { tree: { sha: "base-tree" } })
      if (pathname.endsWith("/git/trees")) return json(201, { sha: "new-tree" })
      if (pathname.endsWith("/git/commits")) return json(201, { sha: "new-commit" })
      if (pathname.endsWith("/git/refs/heads/main")) return json(422, {}, "Update is not a fast forward")
      throw new Error(`unexpected ${pathname}`)
    },
  })
  assert.deepEqual(result, { status: 422, message: "conflict" })
})
