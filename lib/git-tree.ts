export type FileChange = { path: string; bytes: Buffer | null }

export type TreeEntry = {
  path: string
  mode: "100644"
  type: "blob"
  sha: string | null
}

export function eventAssetPath(url: string, slug: string) {
  const prefix = `/events/${slug}/`
  if (!url.startsWith(prefix)) return null
  const name = url.slice(prefix.length)
  if (!name || name.includes("/") || name.includes("..")) return null
  return `public/events/${slug}/${name}`
}

export function retargetEventUrl(url: string, fromSlug: string, toSlug: string) {
  const prefix = `/events/${fromSlug}/`
  if (!fromSlug || fromSlug === toSlug || !url.startsWith(prefix)) return url
  return `/events/${toSlug}/${url.slice(prefix.length)}`
}

export function safeImageName(filename: string, unique = Date.now().toString(36)) {
  const lower = filename.toLowerCase()
  const extMatch = lower.match(/\.(jpe?g|png|webp|gif)$/)
  const ext = extMatch ? (extMatch[0] === ".jpeg" ? ".jpg" : extMatch[0]) : ".jpg"
  const stem = lower.replace(/\.(jpe?g|png|webp|gif)$/, "").replace(/[^a-z0-9]+/g, "").slice(0, 24) || "imagem"
  return `${stem}-${unique}${ext}`
}

export function treeEntries(changes: FileChange[], blobSha: (path: string) => string): TreeEntry[] {
  return changes.map((change) => ({
    path: change.path,
    mode: "100644",
    type: "blob",
    sha: change.bytes === null ? null : blobSha(change.path),
  }))
}

/**
 * One commit's file list: new bytes are written, missing kept paths are removed,
 * and a renamed event drops the previous JSON plus the old image folder.
 */
export function planChanges(input: {
  jsonPath: string
  jsonBytes: Buffer
  previousJsonPath: string | null
  uploads: { path: string; bytes: Buffer }[]
  existingPaths: string[]
  keepPaths: string[]
}): FileChange[] {
  const keep = new Set(input.keepPaths)
  const changes: FileChange[] = []
  const written = new Set<string>()
  for (const upload of input.uploads) {
    if (written.has(upload.path)) continue
    written.add(upload.path)
    keep.add(upload.path)
    changes.push({ path: upload.path, bytes: upload.bytes })
  }
  changes.push({ path: input.jsonPath, bytes: input.jsonBytes })
  if (input.previousJsonPath && input.previousJsonPath !== input.jsonPath) {
    changes.push({ path: input.previousJsonPath, bytes: null })
  }
  for (const existing of input.existingPaths) {
    if (!keep.has(existing)) changes.push({ path: existing, bytes: null })
  }
  return changes
}
