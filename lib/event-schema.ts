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
import { centsToInput, eurosToCents, isAllowedAmount } from "@/lib/money"
import { youtubeIdFromUrl, youtubeWatchUrl } from "@/lib/youtube"
import type { EventFormValues, Facilitator, GalleryItem, ProgrammeItem, Testimonial } from "@/lib/types"

const programmeItem = z.object({
  time: z.string().trim().max(limits.programmeTime),
  title: z.string().trim().max(limits.programmeTitle),
  description: z.string().trim().max(limits.programmeDescription),
})

const facilitator = z.object({
  name: z.string().trim().max(limits.facilitatorName),
  photoUrl: z.string().trim().max(limits.facilitatorPhoto),
  bio: z.string().trim(),
})

const galleryItem = z.object({
  url: z.string().trim().max(limits.galleryUrl),
  alt: z.string().trim().max(limits.galleryAlt),
})

const testimonial = z.object({
  quote: z.string().trim().max(limits.testimonialQuote),
  author: z.string().trim().max(limits.testimonialAuthor),
  detail: z.string().trim().max(limits.testimonialDetail),
})

export const storedEventSchema = z.object({
  title: z.string().trim().min(3).max(limits.title),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  subtitle: z.string().max(limits.subtitle),
  type: z.enum(eventTypes),
  status: z.enum(eventStatuses),
  statusNote: z.string().max(limits.statusNote),
  isExample: z.boolean(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().nullable(),
  allDay: z.boolean(),
  format: z.enum(eventFormats),
  venueName: z.string().max(limits.venueName),
  venueAddress: z.string().max(limits.venueAddress),
  venueCity: z.string().max(limits.venueCity),
  onlineLink: z.string().max(limits.onlineLink),
  heroImageUrl: z.string().trim().min(1).max(limits.heroImageUrl),
  heroImageAlt: z.string().trim().min(1).max(limits.heroImageAlt),
  photo2Url: z.string().max(limits.photoUrl),
  photo2Alt: z.string().max(limits.photoAlt),
  photo2Caption: z.string().max(limits.photoCaption),
  photo3Url: z.string().max(limits.photoUrl),
  photo3Alt: z.string().max(limits.photoAlt),
  photo3Caption: z.string().max(limits.photoCaption),
  venuePhoto1Url: z.string().max(limits.photoUrl),
  venuePhoto1Alt: z.string().max(limits.photoAlt),
  venuePhoto2Url: z.string().max(limits.photoUrl),
  venuePhoto2Alt: z.string().max(limits.photoAlt),
  shortPitch: z.string().max(limits.shortPitch),
  about: z.string().max(limits.about),
  programme: z.array(programmeItem).max(limits.programmeMax),
  whatToBring: z.string().max(limits.whatToBring),
  facilitators: z.array(facilitator).max(limits.facilitatorMax),
  priceLabel: z.string().max(limits.priceLabel),
  priceDetails: z.string().max(limits.priceDetails),
  priceAmountCents: z.number().int().nullable(),
  donationMinCents: z.number().int().nullable(),
  donationMaxCents: z.number().int().nullable(),
  capacity: z.number().int().nullable(),
  ctaLabel: z.string().max(limits.ctaLabel),
  registrationMode: z.enum(registrationModes),
  externalUrl: z.string().max(limits.externalUrl),
  gallery: z.array(galleryItem).max(limits.galleryMax),
  testimonials: z.array(testimonial).max(limits.testimonialMax),
  seoTitle: z.string().max(limits.seoTitle),
  seoDescription: z.string().max(limits.seoDescription),
  ogImageUrl: z.string().max(limits.ogImageUrl),
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{0,11}$/),
  stripePriceId: z.string().regex(/^$|^price_[A-Za-z0-9]+$/),
})

export type StoredEvent = z.infer<typeof storedEventSchema>

const photoDefaults = {
  photo2Url: "",
  photo2Alt: "",
  photo2Caption: "",
  photo3Url: "",
  photo3Alt: "",
  photo3Caption: "",
  venuePhoto1Url: "",
  venuePhoto1Alt: "",
  venuePhoto2Url: "",
  venuePhoto2Alt: "",
  youtubeId: "",
  stripePriceId: "",
}

/** Older files may omit the optional photo slots. The hero stays required. */
export function normalizeStoredEvent(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value
  return { ...photoDefaults, ...(value as Record<string, unknown>) }
}

export function serializeEvent(event: StoredEvent) {
  return `${JSON.stringify(event, null, 2)}\n`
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

function issues(error: z.ZodError) {
  const fieldErrors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form"
    if (!fieldErrors[key]) fieldErrors[key] = issue.message
  }
  return fieldErrors
}

export function parseEventForm(formData: FormData):
  | { ok: true; data: StoredEvent }
  | { ok: false; fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {}
  const price = readMoney(str(formData, "priceAmount"), "priceAmount", fieldErrors)
  const donationMin = readMoney(str(formData, "donationMin"), "donationMin", fieldErrors)
  const donationMax = readMoney(str(formData, "donationMax"), "donationMax", fieldErrors)
  const capacity = readCapacity(str(formData, "capacity"), fieldErrors)
  const programme = readIndexed(formData, "programme", ["time", "title", "description"])
    .map((row) => ({ time: row.time?.trim() ?? "", title: row.title?.trim() ?? "", description: row.description?.trim() ?? "" }))
    .filter((item) => item.time || item.title || item.description)
  const facilitators = readIndexed(formData, "facilitators", ["name", "photoUrl", "bio"])
    .map((row) => ({ name: row.name?.trim() ?? "", photoUrl: row.photoUrl?.trim() ?? "", bio: row.bio?.trim() ?? "" }))
    .filter((item) => item.name || item.photoUrl || item.bio)
  const gallery = readIndexed(formData, "gallery", ["url", "alt"])
    .map((row) => ({ url: row.url?.trim() ?? "", alt: row.alt?.trim() ?? "" }))
    .filter((item) => item.url || item.alt)
  const testimonials = readIndexed(formData, "testimonials", ["quote", "author", "detail"])
    .map((row) => ({ quote: row.quote?.trim() ?? "", author: row.author?.trim() ?? "", detail: row.detail?.trim() ?? "" }))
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
    photo2Url: str(formData, "photo2Url").trim(),
    photo2Alt: str(formData, "photo2Alt"),
    photo2Caption: str(formData, "photo2Caption"),
    photo3Url: str(formData, "photo3Url").trim(),
    photo3Alt: str(formData, "photo3Alt"),
    photo3Caption: str(formData, "photo3Caption"),
    venuePhoto1Url: str(formData, "venuePhoto1Url").trim(),
    venuePhoto1Alt: str(formData, "venuePhoto1Alt"),
    venuePhoto2Url: str(formData, "venuePhoto2Url").trim(),
    venuePhoto2Alt: str(formData, "venuePhoto2Alt"),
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
    youtubeUrl: str(formData, "youtubeUrl").trim(),
    stripePriceId: str(formData, "stripePriceId").trim(),
    programme,
    facilitators,
    gallery,
    testimonials,
  }

  const text = (max: number) => z.string().trim().max(max)
  const schema = z.object({
    title: text(limits.title).min(3, copy.validation.title),
    slug: z.string().trim().min(3, copy.validation.slug).max(limits.slug).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, copy.validation.slug),
    subtitle: text(limits.subtitle),
    type: z.enum(eventTypes),
    status: z.enum(eventStatuses),
    statusNote: text(limits.statusNote),
    isExample: z.boolean(),
    startAt: z.string().refine(isDateTimeInput, copy.validation.date),
    endAt: z.string().refine((value) => value === "" || isDateTimeInput(value), copy.validation.date),
    allDay: z.boolean(),
    format: z.enum(eventFormats),
    venueName: text(limits.venueName),
    venueAddress: text(limits.venueAddress),
    venueCity: text(limits.venueCity),
    onlineLink: z.string().max(limits.onlineLink),
    heroImageUrl: z.string().trim().min(1, copy.validation.heroImage).max(limits.heroImageUrl),
    heroImageAlt: text(limits.heroImageAlt).min(1, copy.validation.heroAlt),
    photo2Url: z.string().max(limits.photoUrl),
    photo2Alt: text(limits.photoAlt),
    photo2Caption: text(limits.photoCaption),
    photo3Url: z.string().max(limits.photoUrl),
    photo3Alt: text(limits.photoAlt),
    photo3Caption: text(limits.photoCaption),
    venuePhoto1Url: z.string().max(limits.photoUrl),
    venuePhoto1Alt: text(limits.photoAlt),
    venuePhoto2Url: z.string().max(limits.photoUrl),
    venuePhoto2Alt: text(limits.photoAlt),
    shortPitch: text(limits.shortPitch),
    about: text(limits.about),
    whatToBring: text(limits.whatToBring),
    priceLabel: text(limits.priceLabel),
    priceDetails: text(limits.priceDetails),
    ctaLabel: text(limits.ctaLabel),
    registrationMode: z.enum(registrationModes),
    externalUrl: z.string().max(limits.externalUrl),
    seoTitle: text(limits.seoTitle),
    seoDescription: text(limits.seoDescription),
    ogImageUrl: z.string().max(limits.ogImageUrl),
    youtubeUrl: z.string().max(limits.youtubeUrl),
    stripePriceId: z.string().max(limits.stripePriceId),
    programme: z.array(programmeItem).max(limits.programmeMax),
    facilitators: z.array(facilitator).max(limits.facilitatorMax),
    gallery: z.array(galleryItem).max(limits.galleryMax),
    testimonials: z.array(testimonial).max(limits.testimonialMax),
  }).superRefine((data, ctx) => {
    if (data.endAt && isDateTimeInput(data.startAt) && isDateTimeInput(data.endAt)) {
      if (lisbonInputToUtc(data.endAt).getTime() < lisbonInputToUtc(data.startAt).getTime()) {
        ctx.addIssue({ code: "custom", path: ["endAt"], message: copy.validation.endBeforeStart })
      }
    }
    if (data.onlineLink && !isHttpUrl(data.onlineLink)) ctx.addIssue({ code: "custom", path: ["onlineLink"], message: copy.validation.onlineLink })
    if (data.externalUrl && !isHttpUrl(data.externalUrl)) ctx.addIssue({ code: "custom", path: ["externalUrl"], message: copy.validation.externalUrl })
    if (!isAssetUrl(data.heroImageUrl)) ctx.addIssue({ code: "custom", path: ["heroImageUrl"], message: copy.validation.imageUrl })
    if (data.ogImageUrl && !isAssetUrl(data.ogImageUrl)) ctx.addIssue({ code: "custom", path: ["ogImageUrl"], message: copy.validation.imageUrl })
    refineOptionalPhoto(data, ctx, "photo2")
    refineOptionalPhoto(data, ctx, "photo3")
    refineVenuePhoto(data, ctx, "venuePhoto1")
    refineVenuePhoto(data, ctx, "venuePhoto2")
    data.programme.forEach((item, index) => {
      if (!item.title) ctx.addIssue({ code: "custom", path: ["programme", index, "title"], message: copy.validation.programmeTitle })
    })
    data.facilitators.forEach((item, index) => {
      if (!item.name) ctx.addIssue({ code: "custom", path: ["facilitators", index, "name"], message: copy.validation.facilitatorName })
      if (!isAssetUrl(item.photoUrl)) ctx.addIssue({ code: "custom", path: ["facilitators", index, "photoUrl"], message: copy.validation.imageUrl })
    })
    data.gallery.forEach((item, index) => {
      if (!item.url || !item.alt) ctx.addIssue({ code: "custom", path: ["gallery", index, "alt"], message: copy.validation.galleryAlt })
      if (item.url && !isAssetUrl(item.url)) ctx.addIssue({ code: "custom", path: ["gallery", index, "url"], message: copy.validation.imageUrl })
    })
    data.testimonials.forEach((item, index) => {
      if (!item.quote || !item.author) ctx.addIssue({ code: "custom", path: ["testimonials", index, "quote"], message: copy.validation.testimonial })
    })
    if (data.youtubeUrl && youtubeIdFromUrl(data.youtubeUrl) === null) {
      ctx.addIssue({ code: "custom", path: ["youtubeUrl"], message: copy.validation.youtube })
    }
    if (data.registrationMode === "paid" && data.stripePriceId && !/^price_[A-Za-z0-9]+$/.test(data.stripePriceId)) {
      ctx.addIssue({ code: "custom", path: ["stripePriceId"], message: copy.validation.stripePriceFormat })
    }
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
    if (isPublic && !data.shortPitch.trim()) ctx.addIssue({ code: "custom", path: ["shortPitch"], message: copy.validation.pitch })
    if (isPublic && data.format !== "online" && !data.venueName.trim() && !data.venueCity.trim()) {
      ctx.addIssue({ code: "custom", path: ["venueCity"], message: copy.validation.place })
    }
    if (isPublic && data.format !== "presencial" && !isHttpUrl(data.onlineLink)) {
      ctx.addIssue({ code: "custom", path: ["onlineLink"], message: copy.validation.onlineRequired })
    }
  })

  const parsed = schema.safeParse(raw)
  if (!parsed.success) return { ok: false, fieldErrors: { ...fieldErrors, ...issues(parsed.error) } }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors }

  const youtubeId = youtubeIdFromUrl(parsed.data.youtubeUrl) || ""
  const { youtubeUrl, ...withoutYoutubeUrl } = parsed.data
  void youtubeUrl
  const stored = storedEventSchema.parse({
    ...withoutYoutubeUrl,
    startAt: lisbonInputToUtc(parsed.data.startAt).toISOString(),
    endAt: parsed.data.endAt ? lisbonInputToUtc(parsed.data.endAt).toISOString() : null,
    priceAmountCents: price,
    donationMinCents: donationMin,
    donationMaxCents: donationMax,
    capacity,
    ctaLabel: parsed.data.ctaLabel || copy.register.submit,
    youtubeId,
    stripePriceId: parsed.data.registrationMode === "paid" ? parsed.data.stripePriceId : "",
  })
  return { ok: true, data: stored }
}

function refineVenuePhoto(
  data: { venuePhoto1Url: string; venuePhoto1Alt: string; venuePhoto2Url: string; venuePhoto2Alt: string },
  ctx: z.RefinementCtx,
  slot: "venuePhoto1" | "venuePhoto2",
) {
  const url = data[`${slot}Url`]
  const alt = data[`${slot}Alt`]
  if (url && !isAssetUrl(url)) ctx.addIssue({ code: "custom", path: [`${slot}Url`], message: copy.validation.imageUrl })
  if (url && !alt.trim()) ctx.addIssue({ code: "custom", path: [`${slot}Alt`], message: copy.validation.photoAlt })
  if (!url && alt.trim()) ctx.addIssue({ code: "custom", path: [`${slot}Url`], message: copy.validation.photoNeedsImage })
}

function refineOptionalPhoto(
  data: { photo2Url: string; photo2Alt: string; photo2Caption: string; photo3Url: string; photo3Alt: string; photo3Caption: string },
  ctx: z.RefinementCtx,
  slot: "photo2" | "photo3",
) {
  const url = data[`${slot}Url`]
  const alt = data[`${slot}Alt`]
  const caption = data[`${slot}Caption`]
  if (url && !isAssetUrl(url)) ctx.addIssue({ code: "custom", path: [`${slot}Url`], message: copy.validation.imageUrl })
  if (url && !alt.trim()) ctx.addIssue({ code: "custom", path: [`${slot}Alt`], message: copy.validation.photoAlt })
  if (!url && (alt.trim() || caption.trim())) ctx.addIssue({ code: "custom", path: [`${slot}Url`], message: copy.validation.photoNeedsImage })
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

export function formValuesFromEvent(event: StoredEvent): EventFormValues {
  return {
    title: event.title,
    slug: event.slug,
    subtitle: event.subtitle,
    type: event.type as EventType,
    status: event.status as EventStatus,
    statusNote: event.statusNote,
    isExample: event.isExample,
    startAt: toLisbonInputValue(new Date(event.startAt)),
    endAt: event.endAt ? toLisbonInputValue(new Date(event.endAt)) : "",
    allDay: event.allDay,
    format: event.format as EventFormat,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    venueCity: event.venueCity,
    onlineLink: event.onlineLink,
    heroImageUrl: event.heroImageUrl,
    heroImageAlt: event.heroImageAlt,
    photo2Url: event.photo2Url,
    photo2Alt: event.photo2Alt,
    photo2Caption: event.photo2Caption,
    photo3Url: event.photo3Url,
    photo3Alt: event.photo3Alt,
    photo3Caption: event.photo3Caption,
    venuePhoto1Url: event.venuePhoto1Url,
    venuePhoto1Alt: event.venuePhoto1Alt,
    venuePhoto2Url: event.venuePhoto2Url,
    venuePhoto2Alt: event.venuePhoto2Alt,
    shortPitch: event.shortPitch,
    about: event.about,
    programme: event.programme.length ? event.programme : [{ time: "", title: "", description: "" }],
    whatToBring: event.whatToBring,
    facilitators: event.facilitators.length ? event.facilitators : [{ name: "", photoUrl: "", bio: "" }],
    priceLabel: event.priceLabel,
    priceDetails: event.priceDetails,
    priceAmount: centsToInput(event.priceAmountCents),
    donationMin: centsToInput(event.donationMinCents),
    donationMax: centsToInput(event.donationMaxCents),
    capacity: event.capacity == null ? "" : String(event.capacity),
    ctaLabel: event.ctaLabel,
    registrationMode: event.registrationMode as RegistrationMode,
    externalUrl: event.externalUrl,
    gallery: event.gallery.length ? event.gallery : [{ url: "", alt: "" }],
    testimonials: event.testimonials.length ? event.testimonials : [{ quote: "", author: "", detail: "" }],
    seoTitle: event.seoTitle,
    seoDescription: event.seoDescription,
    ogImageUrl: event.ogImageUrl,
    youtubeUrl: youtubeWatchUrl(event.youtubeId),
    stripePriceId: event.stripePriceId,
  }
}

export type { Facilitator, GalleryItem, ProgrammeItem, Testimonial }
