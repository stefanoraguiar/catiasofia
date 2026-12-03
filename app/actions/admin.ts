"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { copy } from "@/lib/copy"
import { deleteEvent, listEvents, readEvent, writeEvent } from "@/lib/content"
import { parseEventForm, type StoredEvent } from "@/lib/event-schema"
import { requireAdmin } from "@/lib/session"
import { slugify } from "@/lib/slug"
import type { ActionState } from "@/lib/types"

function refresh(slug: string) {
  revalidatePath("/")
  revalidatePath(`/eventos/${slug}`)
  revalidatePath("/sitemap.xml")
}

export async function saveEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors }
  const originalSlug = String(formData.get("originalSlug") ?? "")
  const sha = String(formData.get("fileSha") ?? "") || null
  const event = parsed.data

  if (originalSlug && originalSlug !== event.slug) {
    const created = await writeEvent(event, null)
    if (!created.ok) return { error: created.error, fieldErrors: created.conflict ? { slug: created.error } : undefined }
    const removed = await deleteEvent(originalSlug, sha ?? "")
    refresh(originalSlug)
    refresh(event.slug)
    if (!removed.ok) return { error: removed.error }
    redirect(`/admin/eventos/${event.slug}?guardado=1`)
  }

  const existing = await readEvent(event.slug)
  if (!originalSlug && existing) return { fieldErrors: { slug: copy.validation.slugTaken } }
  const saved = await writeEvent(event, originalSlug ? sha : null)
  if (!saved.ok) return { error: saved.error, fieldErrors: saved.conflict && !originalSlug ? { slug: saved.error } : undefined }
  refresh(event.slug)
  redirect(`/admin/eventos/${event.slug}?guardado=1`)
}

export async function duplicateEvent(slug: string) {
  await requireAdmin()
  const current = await readEvent(slug)
  if (!current) redirect("/admin")
  const events = await listEvents()
  const taken = new Set(events.map((file) => file.event.slug))
  let next = slugify(`${slug}-copia`) || "encontro-copia"
  let n = 2
  while (taken.has(next)) {
    next = slugify(`${slug}-copia-${n}`) || `encontro-copia-${n}`
    n += 1
  }
  const copyEvent: StoredEvent = {
    ...current.event,
    slug: next,
    title: `${current.event.title} (cópia)`.slice(0, 80),
    status: "draft",
    isExample: false,
  }
  const saved = await writeEvent(copyEvent, null)
  if (!saved.ok) redirect(`/admin/eventos/${slug}?erro=1`)
  redirect(`/admin/eventos/${next}`)
}

export async function deleteEventAction(slug: string, sha: string) {
  await requireAdmin()
  const removed = await deleteEvent(slug, sha)
  if (!removed.ok) redirect(`/admin/eventos/${slug}?erro=1`)
  refresh(slug)
  redirect("/admin")
}
