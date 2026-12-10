import "server-only"
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { copy } from "@/lib/copy"
import { contentWriteMode } from "@/lib/content-mode"
import { normalizeStoredEvent, serializeEvent, storedEventSchema, type StoredEvent } from "@/lib/event-schema"
import { eventAssetPath, planChanges, retargetEventUrl, type FileChange } from "@/lib/git-tree"
import { commitGitChanges, listGithubDirectory, readGithubFile } from "@/lib/github"

const EVENTS_DIR = "content/events"
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type EventFile = { event: StoredEvent; sha: string }

function diskPath(slug: string) {
  if (!SLUG.test(slug)) throw new Error("invalid slug")
  return path.join(process.cwd(), EVENTS_DIR, `${slug}.json`)
}

function hashText(text: string) {
  return createHash("sha256").update(text).digest("hex")
}

function parseStored(text: string, filename: string): StoredEvent {
  const parsed = storedEventSchema.safeParse(normalizeStoredEvent(JSON.parse(text)))
  if (!parsed.success) throw new Error(`Evento inválido em ${filename}`)
  return parsed.data
}

async function listDisk(): Promise<EventFile[]> {
  const directory = path.join(process.cwd(), EVENTS_DIR)
  let names: string[] = []
  try {
    names = await readdir(directory)
  } catch {
    return []
  }
  const files = await Promise.all(
    names.filter((name) => name.endsWith(".json")).map(async (name) => {
      const text = await readFile(path.join(directory, name), "utf8")
      return { event: parseStored(text, name), sha: hashText(text) }
    }),
  )
  return files.sort((a, b) => a.event.startAt.localeCompare(b.event.startAt))
}

async function readDisk(slug: string): Promise<EventFile | null> {
  try {
    const text = await readFile(diskPath(slug), "utf8")
    return { event: parseStored(text, `${slug}.json`), sha: hashText(text) }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null
    throw error
  }
}

export function readPublishedEventsSync() {
  const directory = path.join(process.cwd(), EVENTS_DIR)
  let names: string[] = []
  try {
    names = readdirSync(directory)
  } catch {
    return [] as StoredEvent[]
  }
  return names
    .filter((name) => name.endsWith(".json"))
    .map((name) => parseStored(readFileSync(path.join(directory, name), "utf8"), name))
    .filter((event) => event.status !== "draft")
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
}

export async function listEvents(): Promise<EventFile[]> {
  if (contentWriteMode() === "local") return listDisk()
  const entries = await listGithubDirectory(EVENTS_DIR)
  const files = await Promise.all(
    entries.filter((entry) => entry.name.endsWith(".json")).map(async (entry) => {
      const file = await readGithubFile(entry.path)
      if (!file?.text) return null
      return { event: parseStored(file.text, entry.name), sha: file.sha }
    }),
  )
  return files.filter((file): file is EventFile => file !== null).sort((a, b) => a.event.startAt.localeCompare(b.event.startAt))
}

export async function readEvent(slug: string): Promise<EventFile | null> {
  if (!SLUG.test(slug)) return null
  if (contentWriteMode() === "local") return readDisk(slug)
  const file = await readGithubFile(`${EVENTS_DIR}/${slug}.json`)
  if (!file?.text) return null
  return { event: parseStored(file.text, `${slug}.json`), sha: file.sha }
}

export async function readPublishedEvent(slug: string) {
  const file = await readDisk(slug)
  if (!file || file.event.status === "draft") return null
  return file.event
}

type WriteResult = { ok: true } | { ok: false; conflict?: boolean; error: string }

export type UploadBytes = { path: string; bytes: Buffer }

function imageDir(slug: string) {
  return path.join(process.cwd(), "public", "events", slug)
}

/** Keep disk access inside the two folders the admin is allowed to change. */
function localFile(relativePath: string) {
  const normalized = relativePath.replaceAll("\\", "/")
  if (normalized.includes("..")) throw new Error("path")
  if (normalized.startsWith("content/events/") && normalized.endsWith(".json")) {
    const name = normalized.slice("content/events/".length)
    if (!name.includes("/")) return path.join(process.cwd(), "content", "events", name)
  }
  if (normalized.startsWith("public/events/")) {
    const [slug, name, extra] = normalized.slice("public/events/".length).split("/")
    if (slug && name && extra === undefined && SLUG.test(slug) && /^[a-z0-9._-]+$/i.test(name)) {
      return path.join(process.cwd(), "public", "events", slug, name)
    }
  }
  throw new Error("path")
}

function urlsOf(event: StoredEvent) {
  return [
    event.heroImageUrl,
    event.photo2Url,
    event.photo3Url,
    event.venuePhoto1Url,
    event.venuePhoto2Url,
    event.ogImageUrl,
    ...event.gallery.map((item) => item.url),
    ...event.facilitators.map((item) => item.photoUrl),
  ].filter(Boolean)
}

function retargetEvent(event: StoredEvent, fromSlug: string, toSlug: string): StoredEvent {
  const move = (url: string) => retargetEventUrl(url, fromSlug, toSlug)
  return {
    ...event,
    heroImageUrl: move(event.heroImageUrl),
    photo2Url: move(event.photo2Url),
    photo3Url: move(event.photo3Url),
    venuePhoto1Url: move(event.venuePhoto1Url),
    venuePhoto2Url: move(event.venuePhoto2Url),
    ogImageUrl: move(event.ogImageUrl),
    gallery: event.gallery.map((item) => ({ ...item, url: move(item.url) })),
    facilitators: event.facilitators.map((item) => ({ ...item, photoUrl: move(item.photoUrl) })),
  }
}

async function listLocalImages(slug: string) {
  try {
    const names = await readdir(imageDir(slug))
    return names.filter((name) => !name.startsWith(".")).map((name) => `public/events/${slug}/${name}`)
  } catch {
    return []
  }
}

async function listImages(slug: string) {
  if (!SLUG.test(slug)) return []
  if (contentWriteMode() === "local") return listLocalImages(slug)
  const entries = await listGithubDirectory(`public/events/${slug}`)
  return entries.map((entry) => entry.path)
}

async function readAsset(relativePath: string) {
  if (contentWriteMode() === "local") {
    try {
      return await readFile(localFile(relativePath))
    } catch {
      return null
    }
  }
  const file = await readGithubFile(relativePath)
  return file?.bytes ?? null
}

async function matchesSha(relativePath: string, sha: string) {
  if (contentWriteMode() === "local") {
    try {
      const text = await readFile(localFile(relativePath), "utf8")
      return hashText(text) === sha
    } catch {
      return false
    }
  }
  const file = await readGithubFile(relativePath)
  return file?.sha === sha
}

async function applyChanges(message: string, changes: FileChange[]): Promise<WriteResult> {
  if (contentWriteMode() === "local") {
    for (const change of changes) {
      if (!change.bytes) continue
      const full = localFile(change.path)
      await mkdir(path.dirname(full), { recursive: true })
      await writeFile(full, change.bytes)
    }
    for (const change of changes) {
      if (change.bytes) continue
      await rm(localFile(change.path), { force: true })
    }
    return { ok: true }
  }
  const result = await commitGitChanges(message, changes)
  if ("ok" in result) return { ok: true }
  if (result.message === "conflict") return { ok: false, conflict: true, error: copy.validation.conflict }
  return { ok: false, error: copy.validation.generic }
}

export async function saveEventFiles(
  event: StoredEvent,
  sha: string | null,
  originalSlug: string | null,
  uploads: UploadBytes[],
  options?: { keepPrevious?: boolean },
): Promise<WriteResult> {
  const previousSlug = originalSlug || null
  const keepPrevious = options?.keepPrevious === true
  const checkPath = `${EVENTS_DIR}/${(sha ? previousSlug || event.slug : event.slug)}.json`
  if (sha) {
    const matches = await matchesSha(checkPath, sha)
    if (!matches) return { ok: false, conflict: true, error: copy.validation.conflict }
  } else if (await readEvent(event.slug)) {
    return { ok: false, conflict: true, error: copy.validation.slugTaken }
  }

  let next = event
  const writes = [...uploads]
  if (previousSlug && previousSlug !== event.slug) {
    next = retargetEvent(event, previousSlug, event.slug)
    for (const url of urlsOf(next)) {
      const destination = eventAssetPath(url, event.slug)
      const source = eventAssetPath(retargetEventUrl(url, event.slug, previousSlug), previousSlug)
      if (!destination || !source || writes.some((item) => item.path === destination)) continue
      const bytes = await readAsset(source)
      if (bytes) writes.push({ path: destination, bytes })
    }
  }

  const dropPrevious = Boolean(previousSlug && previousSlug !== event.slug && !keepPrevious)
  const existing = [
    ...(dropPrevious && previousSlug ? await listImages(previousSlug) : []),
    ...(await listImages(event.slug)),
  ]
  const keepPaths = urlsOf(next).map((url) => eventAssetPath(url, next.slug)).filter((item): item is string => Boolean(item))
  const changes = planChanges({
    jsonPath: `${EVENTS_DIR}/${next.slug}.json`,
    jsonBytes: Buffer.from(serializeEvent(next), "utf8"),
    previousJsonPath: dropPrevious && previousSlug ? `${EVENTS_DIR}/${previousSlug}.json` : null,
    uploads: writes,
    existingPaths: existing,
    keepPaths,
  })
  return applyChanges(`${previousSlug && !keepPrevious ? "Atualizar" : "Criar"} evento: ${next.title}`, changes)
}

export async function writeEvent(event: StoredEvent, sha: string | null): Promise<WriteResult> {
  return saveEventFiles(event, sha, sha ? event.slug : null, [])
}

export async function deleteEvent(slug: string, sha: string): Promise<WriteResult> {
  if (!SLUG.test(slug)) return { ok: false, error: copy.validation.generic }
  const current = await readEvent(slug)
  if (!current) {
    if (contentWriteMode() === "local") await rm(imageDir(slug), { recursive: true, force: true })
    return { ok: true }
  }
  if (current.sha !== sha) return { ok: false, conflict: true, error: copy.validation.conflict }
  const images = await listImages(slug)
  const changes = planChanges({
    jsonPath: `${EVENTS_DIR}/${slug}.json`,
    jsonBytes: Buffer.alloc(0),
    previousJsonPath: null,
    uploads: [],
    existingPaths: images,
    keepPaths: [],
  }).map((change) => ({ ...change, bytes: null }))
  const removed = await applyChanges(`Apagar evento ${slug}`, changes)
  if (removed.ok && contentWriteMode() === "local") {
    await rm(imageDir(slug), { recursive: true, force: true })
  }
  return removed
}
