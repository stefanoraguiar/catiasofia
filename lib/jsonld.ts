import { copy } from "@/lib/copy"
import { absoluteUrl, MAIN_SITE, siteUrl } from "@/lib/site"
import type { PublicEvent } from "@/lib/types"

export function eventJsonLd(event: PublicEvent) {
  const attendance =
    event.format === "online"
      ? "https://schema.org/OnlineEventAttendanceMode"
      : event.format === "hibrido"
        ? "https://schema.org/MixedEventAttendanceMode"
        : "https://schema.org/OfflineEventAttendanceMode"
  const eventStatus =
    event.status === "cancelled"
      ? "https://schema.org/EventCancelled"
      : event.status === "postponed"
        ? "https://schema.org/EventPostponed"
        : "https://schema.org/EventScheduled"
  const location =
    event.format === "online"
      ? {
          "@type": "VirtualLocation",
          url: `${siteUrl()}/eventos/${event.slug}`,
        }
      : {
          "@type": "Place",
          name: event.venueName || event.venueCity || copy.meta.siteName,
          address: {
            "@type": "PostalAddress",
            streetAddress: event.venueAddress || undefined,
            addressLocality: event.venueCity || undefined,
            addressCountry: "PT",
          },
        }
  const url = `${siteUrl()}/eventos/${event.slug}`
  const price =
    event.registrationMode === "paid" && event.priceAmountCents != null
      ? (event.priceAmountCents / 100).toFixed(2)
      : event.registrationMode === "donation" && event.donationMinCents != null
        ? (event.donationMinCents / 100).toFixed(2)
        : event.registrationMode === "free"
          ? "0"
          : undefined
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.seoDescription || event.shortPitch || event.subtitle || undefined,
    startDate: event.startAt,
    endDate: event.endAt || undefined,
    eventAttendanceMode: attendance,
    eventStatus,
    image: absoluteUrl(event.ogImageUrl || event.heroImageUrl),
    url,
    inLanguage: "pt-PT",
    location,
    organizer: {
      "@type": "Person",
      name: "Cátia Sofia",
      url: MAIN_SITE,
    },
    offers: price
      ? {
          "@type": "Offer",
          price,
          priceCurrency: "EUR",
          availability:
            event.spotsLeft === 0
              ? "https://schema.org/SoldOut"
              : "https://schema.org/InStock",
          url: event.registrationMode === "external" ? event.externalUrl : url,
        }
      : event.registrationMode === "external"
        ? { "@type": "Offer", url: event.externalUrl, availability: "https://schema.org/InStock" }
        : undefined,
  }
}
