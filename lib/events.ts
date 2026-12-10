import { isPastEvent } from "@/lib/dates"
import { readPublishedEventsSync, type EventFile } from "@/lib/content"
import type { StoredEvent } from "@/lib/event-schema"
import type { PublicEvent } from "@/lib/types"

export function toPublicEvent(event: StoredEvent): PublicEvent {
  return {
    id: event.slug,
    title: event.title,
    slug: event.slug,
    subtitle: event.subtitle,
    type: event.type,
    status: event.status,
    statusNote: event.statusNote,
    isExample: event.isExample,
    startAt: event.startAt,
    endAt: event.endAt,
    allDay: event.allDay,
    format: event.format,
    venueName: event.venueName,
    venueAddress: event.venueAddress,
    venueCity: event.venueCity,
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
    programme: event.programme.filter((item) => item.title),
    whatToBring: event.whatToBring,
    facilitators: event.facilitators.filter((item) => item.name),
    priceLabel: event.priceLabel,
    priceDetails: event.priceDetails,
    priceAmountCents: event.priceAmountCents,
    donationMinCents: event.donationMinCents,
    donationMaxCents: event.donationMaxCents,
    capacity: event.capacity,
    spotsLeft: null,
    ctaLabel: event.ctaLabel,
    registrationMode: event.registrationMode,
    externalUrl: event.externalUrl,
    gallery: event.gallery.filter((item) => item.url && item.alt),
    testimonials: event.testimonials.filter((item) => item.quote && item.author),
    seoTitle: event.seoTitle,
    seoDescription: event.seoDescription,
    ogImageUrl: event.ogImageUrl,
    youtubeId: event.youtubeId,
    isPast: isPastEvent({
      startAt: new Date(event.startAt),
      endAt: event.endAt ? new Date(event.endAt) : null,
      allDay: event.allDay,
    }),
    updatedAt: event.startAt,
  }
}

export function listPublicEvents() {
  return readPublishedEventsSync().map(toPublicEvent)
}

export function getPublicEvent(slug: string) {
  return listPublicEvents().find((event) => event.slug === slug) ?? null
}

export function getStoredPublicEvent(slug: string) {
  return readPublishedEventsSync().find((event) => event.slug === slug) ?? null
}

export type { EventFile }
