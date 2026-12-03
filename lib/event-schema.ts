import "server-only"
import { z } from "zod"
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
import { isDateTimeInput, lisbonInputToUtc, toLisbonInputValue } from "@/lib/dates"
import { limits } from "@/lib/limits"
import { eurosToCents, isAllowedAmount } from "@/lib/money"
import type { Event } from "@prisma/client"
import type {
  EventFormValues,
  Facilitator,
  GalleryItem,
  ProgrammeItem,
  Testimonial,
} from "@/lib/types"

const typeSchema = z.enum(eventTypes)
const statusSchema = z.enum(eventStatuses)
const formatSchema = z.enum(eventFormats)
const modeSchema = z.enum(registrationModes)

export type ParsedEvent = {
  title: string
  slug: string
  subtitle: string
  type: EventType
  status: EventStatus
  statusNote: string
  isExample: boolean
  startAt: Date
  endAt: Date | null
  allDay: boolean
  format: EventFormat
  venueName: string
  venueAddress: string
  venueCity: string
  onlineLink: string
  heroImageUrl: string
  heroImageAlt: string
  shortPitch: string
  about: string
  programme: ProgrammeItem[]
  whatToBring: string
  facilitators: Facilitator[]
  priceLabel: string
  priceDetails: string
  priceAmountCents: number | null
  donationMinCents: number | null
  donationMaxCents: number | null
  capacity: number | null
  ctaLabel: string
  registrationMode: RegistrationMode
  externalUrl: string
  gallery: GalleryItem[]
  testimonials: Testimonial[]
  seoTitle: string
  seoDescription: string
  ogImageUrl: string
}

function str(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === "string" ? value : ""
}

function flag(formData: FormData, key: string) {
  return formData.getAll(key).some((value) => value === "true" || value === "on")
}

function readIndexed(formData: FormData, prefix: string, fields: string[]) {
  const rows = new Map<number, Record<string, string>>()
  const pattern = new RegExp(`^${prefix}\\.(\\d+)\\.(${fields.join("|")})$`)
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue
    const match = pattern.exec(key)
    if (!match) continue
    const index = Number(match[1])
    const field = match[2]
    const row = rows.get(index) ?? {}
    row[field] = value
    rows.set(index, row)
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row)
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

function isAssetUrl(value: string) {
  if (!value) return true
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes(" ")) return true
  return isHttpUrl(value)
}

function issuesToFields(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form"
    if (!fieldErrors[key]) fieldErrors[key] = issue.message
  }
  return fieldErrors
}

const text = (max: number) => z.string().trim().max(max)

export function parseEventForm(formData: FormData):
  | { ok: true; data: ParsedEvent }
  | { ok: false; fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {}
  const price = readMoney(str(formData, "priceAmount"), "priceAmount", fieldErrors)
  const donationMin = readMoney(str(formData, "donationMin"), "donationMin", fieldErrors)
  const donationMax = readMoney(str(formData, "donationMax"), "donationMax", fieldErrors)
  const capacity = readCapacity(str(formData, "capacity"), fieldErrors)

  const programme = readIndexed(formData, "programme", ["time", "title", "description"])
    .map((row) => ({
      time: row.time?.trim() ?? "",
      title: row.title?.trim() ?? "",
      description: row.description?.trim() ?? "",
    }))
    .filter((item) => item.time || item.title || item.description)

  const facilitators = readIndexed(formData, "facilitators", ["name", "photoUrl", "bio"])
    .map((row) => ({
      name: row.name?.trim() ?? "",
      photoUrl: row.photoUrl?.trim() ?? "",
      bio: row.bio?.trim() ?? "",
    }))
    .filter((item) => item.name || item.photoUrl || item.bio)

  const gallery = readIndexed(formData, "gallery", ["url", "alt"])
    .map((row) => ({
      url: row.url?.trim() ?? "",
      alt: row.alt?.trim() ?? "",
    }))
    .filter((item) => item.url || item.alt)

  const testimonials = readIndexed(formData, "testimonials", ["quote", "author", "detail"])
    .map((row) => ({
      quote: row.quote?.trim() ?? "",
      author: row.author?.trim() ?? "",
      detail: row.detail?.trim() ?? "",
    }))
    .filter((item) => item.quote || item.author || item.detail)

  const raw = {
    title: str(formData, "title"),
    slug: str(formData, "slug").trim().toLowerCase(),
    subtitle: str(formData, "subtitle"),
    type: str(formData, "type"),
    status: str(formData, "status"),
    statusNote: str(formData, "statusNote"),
    isExample: flag(formData, "isExample"),
    startAt: str(formData, "startAt"),
    endAt: str(formData, "endAt"),
    allDay: flag(formData, "allDay"),
    format: str(formData, "format"),
    venueName: str(formData, "venueName"),
    venueAddress: str(formData, "venueAddress"),
    venueCity: str(formData, "venueCity"),
    onlineLink: str(formData, "onlineLink").trim(),
    heroImageUrl: str(formData, "heroImageUrl").trim(),
    heroImageAlt: str(formData, "heroImageAlt"),
    shortPitch: str(formData, "shortPitch"),
    about: str(formData, "about"),
    whatToBring: str(formData, "whatToBring"),
    priceLabel: str(formData, "priceLabel"),
    priceDetails: str(formData, "priceDetails"),
    ctaLabel: str(formData, "ctaLabel"),
    registrationMode: str(formData, "registrationMode"),
    externalUrl: str(formData, "externalUrl").trim(),
    seoTitle: str(formData, "seoTitle"),
    seoDescription: str(formData, "seoDescription"),
    ogImageUrl: str(formData, "ogImageUrl").trim(),
    programme,
    facilitators,
    gallery,
    testimonials,
  }

  const schema = z.object({
    title: text(limits.title).min(3, copy.validation.title),
    slug: z
      .string()
      .trim()
      .min(3, copy.validation.slug)
      .max(limits.slug)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, copy.validation.slug),
    subtitle: text(limits.subtitle),
    type: typeSchema,
    status: statusSchema,
    statusNote: text(limits.statusNote),
    isExample: z.boolean(),
    startAt: z.string().refine(isDateTimeInput, copy.validation.date),
    endAt: z.string().refine((value) => value === "" || isDateTimeInput(value), copy.validation.date),
    allDay: z.boolean(),
    format: formatSchema,
    venueName: text(limits.venueName),
    venueAddress: text(limits.venueAddress),
    venueCity: text(limits.venueCity),
    onlineLink: z.string().max(limits.onlineLink),
    heroImageUrl: z.string().max(limits.heroImageUrl),
    heroImageAlt: text(limits.heroImageAlt),
    shortPitch: text(limits.shortPitch),
    about: text(limits.about),
    whatToBring: text(limits.whatToBring),
    priceLabel: text(limits.priceLabel),
    priceDetails: text(limits.priceDetails),
    ctaLabel: text(limits.ctaLabel),
    registrationMode: modeSchema,
    externalUrl: z.string().max(limits.externalUrl),
    seoTitle: text(limits.seoTitle),
    seoDescription: text(limits.seoDescription),
    ogImageUrl: z.string().max(limits.ogImageUrl),
    programme: z.array(z.object({
      time: text(limits.programmeTime),
      title: text(limits.programmeTitle),
      description: text(limits.programmeDescription),
    })).max(limits.programmeMax),
    facilitators: z.array(z.object({
      name: text(limits.facilitatorName),
      photoUrl: z.string().max(limits.facilitatorPhoto),
      bio: text(limits.facilitatorBio),
    })).max(limits.facilitatorMax),
    gallery: z.array(z.object({
      url: z.string().max(limits.galleryUrl),
      alt: text(limits.galleryAlt),
    })).max(limits.galleryMax),
    testimonials: z.array(z.object({
      quote: text(limits.testimonialQuote),
      author: text(limits.testimonialAuthor),
      detail: text(limits.testimonialDetail),
    })).max(limits.testimonialMax),
  }).superRefine((data, ctx) => {
    if (data.endAt && isDateTimeInput(data.startAt) && isDateTimeInput(data.endAt)) {
      if (lisbonInputToUtc(data.endAt).getTime() < lisbonInputToUtc(data.startAt).getTime()) {
        ctx.addIssue({ code: "custom", path: ["endAt"], message: copy.validation.endBeforeStart })
      }
    }
    if (data.onlineLink && !isHttpUrl(data.onlineLink)) {
      ctx.addIssue({ code: "custom", path: ["onlineLink"], message: copy.validation.onlineLink })
    }
    if (data.externalUrl && !isHttpUrl(data.externalUrl)) {
      ctx.addIssue({ code: "custom", path: ["externalUrl"], message: copy.validation.externalUrl })
    }
    for (const key of ["heroImageUrl", "ogImageUrl"] as const) {
      if (!isAssetUrl(data[key])) {
        ctx.addIssue({ code: "custom", path: [key], message: copy.validation.imageUrl })
      }
    }
    data.programme.forEach((item, index) => {
      if (!item.title) {
        ctx.addIssue({ code: "custom", path: ["programme", index, "title"], message: copy.validation.programmeTitle })
      }
    })
    data.facilitators.forEach((item, index) => {
      if (!item.name) {
        ctx.addIssue({ code: "custom", path: ["facilitators", index, "name"], message: copy.validation.facilitatorName })
      }
      if (!isAssetUrl(item.photoUrl)) {
        ctx.addIssue({ code: "custom", path: ["facilitators", index, "photoUrl"], message: copy.validation.imageUrl })
      }
    })
    data.gallery.forEach((item, index) => {
      if (!item.url || !item.alt) {
        ctx.addIssue({ code: "custom", path: ["gallery", index, "alt"], message: copy.validation.galleryAlt })
      }
      if (item.url && !isAssetUrl(item.url)) {
        ctx.addIssue({ code: "custom", path: ["gallery", index, "url"], message: copy.validation.imageUrl })
      }
    })
    data.testimonials.forEach((item, index) => {
      if (!item.quote || !item.author) {
        ctx.addIssue({ code: "custom", path: ["testimonials", index, "quote"], message: copy.validation.testimonial })
      }
    })
    if (data.registrationMode === "paid" && (price == null || !isAllowedAmount(price))) {
      ctx.addIssue({ code: "custom", path: ["priceAmount"], message: copy.validation.priceAmount })
    }
    if (data.registrationMode === "donation") {
      if (donationMin == null || donationMax == null || !isAllowedAmount(donationMin) || !isAllowedAmount(donationMax)) {
        ctx.addIssue({ code: "custom", path: ["donationMin"], message: copy.validation.donation })
      } else if (donationMax < donationMin) {
        ctx.addIssue({ code: "custom", path: ["donationMax"], message: copy.validation.donationOrder })
      }
    }
    if (data.registrationMode === "external" && !isHttpUrl(data.externalUrl)) {
      ctx.addIssue({ code: "custom", path: ["externalUrl"], message: copy.validation.externalUrl })
    }
    const isPublic = data.status !== "draft"
    if (isPublic && !data.shortPitch.trim()) {
      ctx.addIssue({ code: "custom", path: ["shortPitch"], message: copy.validation.pitch })
    }
    if (isPublic && data.format !== "online" && !data.venueName.trim() && !data.venueCity.trim()) {
      ctx.addIssue({ code: "custom", path: ["venueCity"], message: copy.validation.place })
    }
    if (isPublic && data.format !== "presencial" && !isHttpUrl(data.onlineLink)) {
      ctx.addIssue({ code: "custom", path: ["onlineLink"], message: copy.validation.onlineRequired })
    }
  })

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, fieldErrors: { ...fieldErrors, ...issuesToFields(parsed.error) } }
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors }

  return {
    ok: true,
    data: {
      ...parsed.data,
      startAt: lisbonInputToUtc(parsed.data.startAt),
      endAt: parsed.data.endAt ? lisbonInputToUtc(parsed.data.endAt) : null,
      priceAmountCents: price,
      donationMinCents: donationMin,
      donationMaxCents: donationMax,
      capacity,
      ctaLabel: parsed.data.ctaLabel || copy.register.submit,
    },
  }
}

function readMoney(raw: string, key: string, fieldErrors: Record<string, string>) {
  if (!raw.trim()) return null
  const cents = eurosToCents(raw)
  if (cents == null) {
    fieldErrors[key] = copy.validation.money
    return null
  }
  return cents
}

function readCapacity(raw: string, fieldErrors: Record<string, string>) {
  if (!raw.trim()) return null
  if (!/^\d+$/.test(raw.trim())) {
    fieldErrors.capacity = copy.validation.capacity
    return null
  }
  const value = Number(raw.trim())
  if (value < 1 || value > limits.capacityMax) {
    fieldErrors.capacity = copy.validation.capacity
    return null
  }
  return value
}

function asList<T>(value: unknown, parse: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return []
  return value.map(parse).filter((item): item is T => item !== null)
}

export function formValuesFromEvent(event: Event): EventFormValues {
  const programme = asList(event.programme, (item) => {
    if (!item || typeof item !== "object") return null
    const row = item as Record<string, unknown>
    return {
      time: String(row.time ?? ""),
      title: String(row.title ?? ""),
      description: String(row.description ?? ""),
    }
  })
  const facilitators = asList(event.facilitators, (item) => {
    if (!item || typeof item !== "object") return null
    const row = item as Record<string, unknown>
    return {
      name: String(row.name ?? ""),
      photoUrl: String(row.photoUrl ?? ""),
      bio: String(row.bio ?? ""),
    }
  })
  const gallery = asList(event.gallery, (item) => {
    if (!item || typeof item !== "object") return null
    const row = item as Record<string, unknown>
    return { url: String(row.url ?? ""), alt: String(row.alt ?? "") }
  })
  const testimonials = asList(event.testimonials, (item) => {
    if (!item || typeof item !== "object") return null
    const row = item as Record<string, unknown>
    return {
      quote: String(row.quote ?? ""),
      author: String(row.author ?? ""),
      detail: String(row.detail ?? ""),
    }
  })

  return {
    title: event.title,
    slug: event.slug,
    subtitle: event.subtitle,
    type: (eventTypes as string[]).includes(event.type) ? event.type as EventType : "outro",
    status: (eventStatuses as string[]).includes(event.status) ? event.status as EventStatus : "draft",
    statusNote: event.statusNote,
    isExample: event.isExample,
    startAt: toLisbonInputValue(event.startAt),
    endAt: event.endAt ? toLisbonInputValue(event.endAt) : "",
    allDay: event.allDay,
    format: (eventFormats as string[]).includes(event.format) ? event.format as EventFormat : "presencial",
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    venueCity: event.venueCity,
    onlineLink: event.onlineLink,
    heroImageUrl: event.heroImageUrl,
    heroImageAlt: event.heroImageAlt,
    shortPitch: event.shortPitch,
    about: event.about,
    programme: programme.length ? programme : [{ time: "", title: "", description: "" }],
    whatToBring: event.whatToBring,
    facilitators: facilitators.length ? facilitators : [{ name: "", photoUrl: "", bio: "" }],
    priceLabel: event.priceLabel,
    priceDetails: event.priceDetails,
    priceAmount: event.priceAmountCents == null ? "" : (event.priceAmountCents / 100).toFixed(2).replace(".", ","),
    donationMin: event.donationMinCents == null ? "" : (event.donationMinCents / 100).toFixed(2).replace(".", ","),
    donationMax: event.donationMaxCents == null ? "" : (event.donationMaxCents / 100).toFixed(2).replace(".", ","),
    capacity: event.capacity == null ? "" : String(event.capacity),
    ctaLabel: event.ctaLabel,
    registrationMode: (registrationModes as string[]).includes(event.registrationMode)
      ? event.registrationMode as RegistrationMode
      : "free",
    externalUrl: event.externalUrl,
    gallery: gallery.length ? gallery : [{ url: "", alt: "" }],
    testimonials: testimonials.length ? testimonials : [{ quote: "", author: "", detail: "" }],
    seoTitle: event.seoTitle,
    seoDescription: event.seoDescription,
    ogImageUrl: event.ogImageUrl,
  }
}
