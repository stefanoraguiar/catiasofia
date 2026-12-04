export function isGithubConflict(status: number, body: string) {
  if (status === 409) return true
  return status === 422 && /sha|exists|already/i.test(body)
}

export function githubWriteBody(bytes: Buffer, message: string, branch: string, sha: string | null) {
  return {
    message,
    content: bytes.toString("base64"),
    branch,
    ...(sha ? { sha } : {}),
  }
}
