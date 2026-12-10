"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { copy } from "@/lib/copy"
import { deleteEvent, listEvents, readEvent, saveEventFiles } from "@/lib/content"
import { parseEventForm, type StoredEvent } from "@/lib/event-schema"
import { safeImageName } from "@/lib/git-tree"
import { requireAdmin } from "@/lib/session"
import { getStripe } from "@/lib/stripe"
import { checkStoredPrice } from "@/lib/stripe-price"
import { slugify } from "@/lib/slug"
import type { ActionState } from "@/lib/types"

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_IMAGE = 4 * 1024 * 1024
const MAX_TOTAL = 9 * 1024 * 1024

async function attachUploads(formData: FormData, slug: string): Promise<{ uploads: { path: string; bytes: Buffer }[]; error?: ActionState }> {
  const uploads: { path: string; bytes: Buffer }[] = []
  let total = 0
  const take = async (key: string, assign: (url: string) => void) => {
    const value = formData.get(key)
    if (!(value instanceof Blob) || value.size === 0) return
    if (!SLUG.test(slug)) {
      throw new Error("slug")
    }
    if (value.size > MAX_IMAGE || total + value.size > MAX_TOTAL) {
      throw new Error("big")
    }
    total += value.size
    const filename = value instanceof File && value.name ? value.name : "imagem.jpg"
    const name = safeImageName(filename, `${Date.now().toString(36)}-${uploads.length}`)
    const url = `/events/${slug}/${name}`
    assign(url)
    uploads.push({ path: `public/events/${slug}/${name}`, bytes: Buffer.from(await value.arrayBuffer()) })
  }
  try {
    await take("heroImageFile", (url) => formData.set("heroImageUrl", url))
    await take("photo2ImageFile", (url) => formData.set("photo2Url", url))
    await take("photo3ImageFile", (url) => formData.set("photo3Url", url))
    await take("venue1ImageFile", (url) => formData.set("venuePhoto1Url", url))
    await take("venue2ImageFile", (url) => formData.set("venuePhoto2Url", url))
    await take("ogImageFile", (url) => formData.set("ogImageUrl", url))
    for (let index = 0; index < 12; index += 1) {
      await take(`galleryFile.${index}`, (url) => formData.set(`gallery.${index}.url`, url))
    }
    for (let index = 0; index < 6; index += 1) {
      await take(`facilitatorFile.${index}`, (url) => formData.set(`facilitators.${index}.photoUrl`, url))
    }
  } catch (error) {
    const kind = error instanceof Error ? error.message : ""
    if (kind === "slug") return { uploads, error: { fieldErrors: { slug: copy.validation.slug } } }
    return { uploads, error: { fieldErrors: { heroImageUrl: copy.admin.uploadTooBig } } }
  }
  return { uploads }
}

function refresh(slug: string) {
  revalidatePath("/")
  revalidatePath(`/eventos/${slug}`)
  revalidatePath("/sitemap.xml")
}

export async function saveEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const slug = slugify(String(formData.get("slug") ?? ""))
  formData.set("slug", slug)
  const attached = await attachUploads(formData, slug)
  if (attached.error) return attached.error
  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors }
  const originalSlug = String(formData.get("originalSlug") ?? "") || null
  const sha = String(formData.get("fileSha") ?? "") || null
  let priceWarning = false
  if (parsed.data.registrationMode === "paid" && parsed.data.stripePriceId) {
    const stripe = getStripe()
    if (stripe) {
      const check = await checkStoredPrice(stripe, parsed.data.stripePriceId, parsed.data.priceAmountCents)
      if (!check.ok) return { fieldErrors: { stripePriceId: check.error } }
      priceWarning = check.warning
    }
  }
  const saved = await saveEventFiles(parsed.data, sha, originalSlug, attached.uploads)
  if (!saved.ok) return { error: saved.error, fieldErrors: saved.conflict && !originalSlug ? { slug: saved.error } : undefined }
  if (originalSlug && originalSlug !== parsed.data.slug) refresh(originalSlug)
  refresh(parsed.data.slug)
  const aviso = priceWarning ? "&aviso=preco" : ""
  redirect(`/admin/eventos/${parsed.data.slug}?guardado=${Date.now().toString(36)}${aviso}`)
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
  const saved = await saveEventFiles(copyEvent, null, current.event.slug, [], { keepPrevious: true })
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
