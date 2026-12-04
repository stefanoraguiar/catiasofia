import "server-only"
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { copy } from "@/lib/copy"
import { contentWriteMode } from "@/lib/content-mode"
import { normalizeStoredEvent, serializeEvent, storedEventSchema, type StoredEvent } from "@/lib/event-schema"
import { deleteGithubFile, listGithubDirectory, readGithubFile, writeGithubFile } from "@/lib/github"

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

export async function writeEvent(event: StoredEvent, sha: string | null): Promise<WriteResult> {
  const body = Buffer.from(serializeEvent(event), "utf8")
  const filePath = `${EVENTS_DIR}/${event.slug}.json`
  if (contentWriteMode() === "local") {
    const current = await readDisk(event.slug)
    if (sha && current && current.sha !== sha) return { ok: false, conflict: true, error: copy.validation.conflict }
    if (!sha && current) return { ok: false, conflict: true, error: copy.validation.slugTaken }
    await mkdir(path.dirname(diskPath(event.slug)), { recursive: true })
    await writeFile(diskPath(event.slug), body)
    return { ok: true }
  }
  const result = await writeGithubFile(filePath, body, `Atualizar evento: ${event.title}`, sha)
  if ("status" in result) {
    if (result.message === "conflict") return { ok: false, conflict: true, error: copy.validation.conflict }
    return { ok: false, error: copy.validation.generic }
  }
  return { ok: true }
}

export async function deleteEvent(slug: string, sha: string): Promise<WriteResult> {
  if (!SLUG.test(slug)) return { ok: false, error: copy.validation.generic }
  if (contentWriteMode() === "local") {
    const current = await readDisk(slug)
    if (!current) return { ok: true }
    if (current.sha !== sha) return { ok: false, conflict: true, error: copy.validation.conflict }
    await unlink(diskPath(slug))
    return { ok: true }
  }
  const result = await deleteGithubFile(`${EVENTS_DIR}/${slug}.json`, `Apagar evento ${slug}`, sha)
  if (result !== true) {
    if (result.message === "conflict") return { ok: false, conflict: true, error: copy.validation.conflict }
    return { ok: false, error: copy.validation.generic }
  }
  return { ok: true }
}

export async function writeImage(slug: string, filename: string, bytes: Buffer) {
  if (!SLUG.test(slug)) return { error: copy.admin.uploadFailed }
  const safe = filename.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^\.+/, "").slice(-60)
  const relative = `public/events/${slug}/${safe}`
  const url = `/events/${slug}/${safe}`
  if (contentWriteMode() === "local") {
    const full = path.join(process.cwd(), "public", "events", slug, safe)
    await mkdir(path.dirname(full), { recursive: true })
    await writeFile(full, bytes)
    return { url }
  }
  const result = await writeGithubFile(relative, bytes, `Imagem para ${slug}`, null)
  if ("status" in result) return { error: copy.admin.uploadFailed }
  return { url }
}
