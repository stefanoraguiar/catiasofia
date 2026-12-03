import { copy } from "@/lib/copy"
import { toLisbonInputValue } from "@/lib/dates"
import type { EventFormValues } from "@/lib/types"

export function blankEventForm(): EventFormValues {
  const day = toLisbonInputValue(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)).slice(0, 10)
  return {
    title: "",
    slug: "",
    subtitle: "",
    type: "workshop",
    status: "draft",
    statusNote: "",
    isExample: false,
    startAt: `${day}T10:00`,
    endAt: "",
    allDay: false,
    format: "presencial",
    venueName: "",
    venueAddress: "",
    venueCity: "",
    onlineLink: "",
    heroImageUrl: "",
    heroImageAlt: "",
    shortPitch: "",
    about: "",
    programme: [{ time: "", title: "", description: "" }],
    whatToBring: "",
    facilitators: [{ name: "", photoUrl: "", bio: "" }],
    priceLabel: "",
    priceDetails: "",
    priceAmount: "",
    donationMin: "",
    donationMax: "",
    capacity: "",
    ctaLabel: copy.register.submit,
    registrationMode: "free",
    externalUrl: "",
    gallery: [{ url: "", alt: "" }],
    testimonials: [{ quote: "", author: "", detail: "" }],
    seoTitle: "",
    seoDescription: "",
    ogImageUrl: "",
  }
}
