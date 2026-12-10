import { copy } from "@/lib/copy"
import { isDateTimeInput, isPastEvent, lisbonInputToUtc } from "@/lib/dates"
import { eurosToCents } from "@/lib/money"
import type { EventFormValues, Facilitator, GalleryItem, ProgrammeItem, PublicEvent, Testimonial } from "@/lib/types"
import { youtubeIdFromUrl } from "@/lib/youtube"

const PLACEHOLDER_START = "2027-06-12T09:00:00.000Z"

/** A public event the admin can render before the form is valid or saved. */
export function previewEventFromForm(input: {
  values: EventFormValues
  programme: ProgrammeItem[]
  facilitators: Facilitator[]
  gallery: GalleryItem[]
  testimonials: Testimonial[]
}): PublicEvent {
  const values = input.values
  const startAt = isDateTimeInput(values.startAt) ? lisbonInputToUtc(values.startAt).toISOString() : PLACEHOLDER_START
  const endAt = values.endAt && isDateTimeInput(values.endAt) ? lisbonInputToUtc(values.endAt).toISOString() : null
  const title = values.title.trim() || copy.admin.previewPlaceholders.title
  const hero = values.heroImageUrl.trim()
  const youtube = youtubeIdFromUrl(values.youtubeUrl)
  const capacity = /^\d+$/.test(values.capacity.trim()) ? Number(values.capacity.trim()) : null
  return {
    id: values.slug.trim() || "encontro",
    title,
    slug: values.slug.trim() || "encontro",
    subtitle: values.subtitle,
    type: values.type,
    status: values.status,
    statusNote: values.statusNote,
    isExample: values.isExample,
    startAt,
    endAt,
    allDay: values.allDay,
    format: values.format,
    venueName: values.venueName,
    venueAddress: values.venueAddress,
    venueCity: values.venueCity,
    heroImageUrl: hero,
    heroImageAlt: values.heroImageAlt.trim() || (hero ? copy.admin.previewPlaceholders.heroAlt : ""),
    photo2Url: values.photo2Url,
    photo2Alt: values.photo2Alt,
    photo2Caption: values.photo2Caption,
    photo3Url: values.photo3Url,
    photo3Alt: values.photo3Alt,
    photo3Caption: values.photo3Caption,
    venuePhoto1Url: values.venuePhoto1Url,
    venuePhoto1Alt: values.venuePhoto1Alt,
    venuePhoto2Url: values.venuePhoto2Url,
    venuePhoto2Alt: values.venuePhoto2Alt,
    shortPitch: values.shortPitch.trim() || copy.admin.previewPlaceholders.pitch,
    about: values.about.trim() || copy.admin.previewPlaceholders.about,
    programme: input.programme.filter((item) => item.title),
    whatToBring: values.whatToBring,
    facilitators: input.facilitators.filter((item) => item.name),
    priceLabel: values.priceLabel,
    priceDetails: values.priceDetails,
    priceAmountCents: eurosToCents(values.priceAmount),
    donationMinCents: eurosToCents(values.donationMin),
    donationMaxCents: eurosToCents(values.donationMax),
    capacity,
    spotsLeft: null,
    ctaLabel: values.ctaLabel.trim() || copy.register.submit,
    registrationMode: values.registrationMode,
    externalUrl: values.externalUrl,
    gallery: input.gallery.filter((item) => item.url && item.alt),
    testimonials: input.testimonials.filter((item) => item.quote && item.author),
    seoTitle: values.seoTitle,
    seoDescription: values.seoDescription,
    ogImageUrl: values.ogImageUrl,
    youtubeId: youtube || "",
    isPast: isPastEvent({ startAt: new Date(startAt), endAt: endAt ? new Date(endAt) : null, allDay: values.allDay }),
    updatedAt: startAt,
  }
}
