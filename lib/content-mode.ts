export type ContentWriteMode = "local" | "github"

/** Local disk unless a GitHub token is set, or CONTENT_WRITE_MODE forces one side. */
export function contentWriteMode(): ContentWriteMode {
  const forced = process.env.CONTENT_WRITE_MODE
  if (forced === "local") return "local"
  if (forced === "github") return "github"
  return process.env.GITHUB_TOKEN ? "github" : "local"
}
