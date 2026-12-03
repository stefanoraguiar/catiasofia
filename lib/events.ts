import "server-only"
import type { Event, Prisma } from "@prisma/client"
import {
  copy,
  eventFormats,
  eventStatuses,
  eventTypes,
  registrationModes,
  type EventFormat,
  type EventStatus,
  type EventType,
  type RegistrationMode,
} from "@/lib/copy"
import { isPastEvent } from "@/lib/dates"
import { db } from "@/lib/db"
import type {
  Facilitator,
  GalleryItem,
  ProgrammeItem,
  PublicEvent,
  Testimonial,
} from "@/lib/types"

const HOLD_MS = 45 * 60 * 1000
const publicStatuses = ["published", "cancelled", "postponed"]

function asObjectList<T>(value: unknown, map: (row: Record<string, unknown>) => T | null): T[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const mapped = map(item as Record<string, unknown>)
    return mapped ? [mapped] : []
  })
}

function text(value: unknown) {
  return typeof value === "string" ? value : ""
}

export function toPublicEvent(event: Event, taken: number): PublicEvent {
  const programme = asObjectList<ProgrammeItem>(event.programme, (row) => {
    const title = text(row.title)
    if (!title) return null
    return { time: text(row.time), title, description: text(row.description) }
  })
  const facilitators = asObjectList<Facilitator>(event.facilitators, (row) => {
    const name = text(row.name)
    if (!name) return null
    return { name, photoUrl: text(row.photoUrl), bio: text(row.bio) }
  })
  const gallery = asObjectList<GalleryItem>(event.gallery, (row) => {
    const url = text(row.url)
    const alt = text(row.alt)
    if (!url || !alt) return null
    return { url, alt }
  })
  const testimonials = asObjectList<Testimonial>(event.testimonials, (row) => {
    const quote = text(row.quote)
    const author = text(row.author)
    if (!quote || !author) return null
    return { quote, author, detail: text(row.detail) }
  })
  const type = (eventTypes as string[]).includes(event.type) ? event.type as EventType : "outro"
  const status = (eventStatuses as string[]).includes(event.status) ? event.status as EventStatus : "draft"
  const format = (eventFormats as string[]).includes(event.format) ? event.format as EventFormat : "presencial"
  const registrationMode = (registrationModes as string[]).includes(event.registrationMode)
    ? event.registrationMode as RegistrationMode
    : "free"
  const spotsLeft = event.capacity == null ? null : Math.max(0, event.capacity - taken)
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    subtitle: event.subtitle,
    type,
    status,
    statusNote: event.statusNote,
    isExample: event.isExample,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt ? event.endAt.toISOString() : null,
    allDay: event.allDay,
    format,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    venueCity: event.venueCity,
    heroImageUrl: event.heroImageUrl,
    heroImageAlt: event.heroImageAlt,
    shortPitch: event.shortPitch,
    about: event.about,
    programme,
    whatToBring: event.whatToBring,
    facilitators,
    priceLabel: event.priceLabel,
    priceDetails: event.priceDetails,
    priceAmountCents: event.priceAmountCents,
    donationMinCents: event.donationMinCents,
    donationMaxCents: event.donationMaxCents,
    capacity: event.capacity,
    spotsLeft,
    ctaLabel: event.ctaLabel || copy.register.submit,
    registrationMode,
    externalUrl: event.externalUrl,
    gallery,
    testimonials,
    seoTitle: event.seoTitle,
    seoDescription: event.seoDescription,
    ogImageUrl: event.ogImageUrl,
    isPast: isPastEvent(event),
    updatedAt: event.updatedAt.toISOString(),
  }
}

export async function takenByEvent(eventIds: string[]) {
  const counts = new Map<string, number>()
  if (eventIds.length === 0) return counts
  const holdSince = new Date(Date.now() - HOLD_MS)
  const grouped = await db().registration.groupBy({
    by: ["eventId"],
    where: {
      eventId: { in: eventIds },
      OR: [
        { status: "confirmed" },
        { status: "pending", createdAt: { gte: holdSince } },
      ],
    },
    _count: { _all: true },
  })
  for (const row of grouped) counts.set(row.eventId, row._count._all)
  return counts
}

export async function listPublicEvents() {
  const events = await db().event.findMany({
    where: { status: { in: publicStatuses } },
    orderBy: { startAt: "asc" },
  })
  const counts = await takenByEvent(events.map((event) => event.id))
  return events.map((event) => toPublicEvent(event, counts.get(event.id) ?? 0))
}

export async function getPublicEventBySlug(slug: string) {
  const event = await db().event.findFirst({
    where: { slug, status: { in: publicStatuses } },
  })
  if (!event) return null
  const counts = await takenByEvent([event.id])
  return { event, publicEvent: toPublicEvent(event, counts.get(event.id) ?? 0) }
}

export async function countTaken(tx: Prisma.TransactionClient, eventId: string) {
  const holdSince = new Date(Date.now() - HOLD_MS)
  return tx.registration.count({
    where: {
      eventId,
      OR: [
        { status: "confirmed" },
        { status: "pending", createdAt: { gte: holdSince } },
      ],
    },
  })
}

export async function uniqueSlug(base: string, ignoreId?: string) {
  const root = base.slice(0, 70) || "encontro"
  let slug = root
  let n = 2
  while (await db().event.findFirst({ where: { slug, NOT: ignoreId ? { id: ignoreId } : undefined } })) {
    slug = `${root}-${n}`.slice(0, 80)
    n += 1
  }
  return slug
}
