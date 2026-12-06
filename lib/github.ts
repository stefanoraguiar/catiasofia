import "server-only"
import { type FileChange } from "@/lib/git-tree"
import { runGitDataCommit } from "@/lib/github-commit"
import { githubWriteBody, isGithubConflict } from "@/lib/github-result"

export { isGithubConflict }

export type GithubFile = {
  path: string
  sha: string
  text?: string
  bytes?: Buffer
}

type GithubError = { status: number; message: string }

function config() {
  const token = process.env.GITHUB_TOKEN
  const repo = process.env.GITHUB_REPO
  const branch = process.env.GITHUB_BRANCH || "main"
  if (!token || !repo) return null
  return { token, repo, branch }
}

export function githubConfigured() {
  return config() !== null
}

async function github(pathname: string, init?: RequestInit) {
  const current = config()
  if (!current) throw new Error("GitHub não está configurado")
  const response = await fetch(`https://api.github.com${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${current.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "catia-sofia-eventos",
      ...(init?.headers ?? {}),
    },
  })
  return response
}

function decodeContent(content: string) {
  return Buffer.from(content.replace(/\n/g, ""), "base64")
}

export async function listGithubDirectory(directory: string) {
  const current = config()
  if (!current) throw new Error("GitHub não está configurado")
  const response = await github(
    `/repos/${current.repo}/contents/${directory}?ref=${encodeURIComponent(current.branch)}`,
  )
  if (response.status === 404) return []
  if (!response.ok) throw new Error(await response.text())
  const data = (await response.json()) as Array<{ name: string; path: string; type: string; sha: string }> | { message?: string }
  if (!Array.isArray(data)) return []
  return data.filter((item) => item.type === "file")
}

export async function readGithubFile(path: string): Promise<GithubFile | null> {
  const current = config()
  if (!current) throw new Error("GitHub não está configurado")
  const response = await github(`/repos/${current.repo}/contents/${path}?ref=${encodeURIComponent(current.branch)}`)
  if (response.status === 404) return null
  if (!response.ok) throw new Error(await response.text())
  const data = (await response.json()) as { sha: string; content?: string; encoding?: string }
  const bytes = data.content ? decodeContent(data.content) : Buffer.alloc(0)
  return { path, sha: data.sha, bytes, text: bytes.toString("utf8") }
}

export async function writeGithubFile(path: string, bytes: Buffer, message: string, sha: string | null): Promise<{ sha: string } | GithubError> {
  const current = config()
  if (!current) return { status: 500, message: "GitHub não está configurado" }
  const response = await github(`/repos/${current.repo}/contents/${path}`, {
    method: "PUT",
    body: JSON.stringify(githubWriteBody(bytes, message, current.branch, sha)),
  })
  const body = await response.text()
  if (isGithubConflict(response.status, body)) return { status: response.status, message: "conflict" }
  if (!response.ok) return { status: response.status, message: "error" }
  const data = JSON.parse(body) as { content?: { sha?: string } }
  return { sha: data.content?.sha ?? "" }
}

export async function commitGitChanges(message: string, changes: FileChange[]): Promise<{ ok: true } | GithubError> {
  const current = config()
  if (!current) return { status: 500, message: "GitHub não está configurado" }
  return runGitDataCommit({
    repo: current.repo,
    branch: current.branch,
    message,
    changes,
    request: async (pathname, init) => {
      const response = await github(pathname, init)
      return {
        ok: response.ok,
        status: response.status,
        json: () => response.json(),
        text: () => response.text(),
      }
    },
  })
}

export async function deleteGithubFile(path: string, message: string, sha: string): Promise<true | GithubError> {
  const current = config()
  if (!current) return { status: 500, message: "GitHub não está configurado" }
  const response = await github(`/repos/${current.repo}/contents/${path}`, {
    method: "DELETE",
    body: JSON.stringify({ message, sha, branch: current.branch }),
  })
  const body = await response.text()
  if (response.status === 404) return true
  if (isGithubConflict(response.status, body)) return { status: response.status, message: "conflict" }
  if (!response.ok) return { status: response.status, message: "error" }
  return true
}
