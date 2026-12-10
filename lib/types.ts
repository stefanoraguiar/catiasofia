import type { EventFormat, EventStatus, EventType, RegistrationMode } from "@/lib/copy"

export type ProgrammeItem = {
  time: string
  title: string
  description: string
}

export type Facilitator = {
  name: string
  photoUrl: string
  bio: string
}

export type GalleryItem = {
  url: string
  alt: string
}

export type Testimonial = {
  quote: string
  author: string
  detail: string
}

export type EventFormValues = {
  title: string
  slug: string
  subtitle: string
  type: EventType
  status: EventStatus
  statusNote: string
  isExample: boolean
  startAt: string
  endAt: string
  allDay: boolean
  format: EventFormat
  venueName: string
  venueAddress: string
  venueCity: string
  onlineLink: string
  heroImageUrl: string
  heroImageAlt: string
  photo2Url: string
  photo2Alt: string
  photo2Caption: string
  photo3Url: string
  photo3Alt: string
  photo3Caption: string
  venuePhoto1Url: string
  venuePhoto1Alt: string
  venuePhoto2Url: string
  venuePhoto2Alt: string
  shortPitch: string
  about: string
  programme: ProgrammeItem[]
  whatToBring: string
  facilitators: Facilitator[]
  priceLabel: string
  priceDetails: string
  priceAmount: string
  donationMin: string
  donationMax: string
  capacity: string
  ctaLabel: string
  registrationMode: RegistrationMode
  externalUrl: string
  gallery: GalleryItem[]
  testimonials: Testimonial[]
  seoTitle: string
  seoDescription: string
  ogImageUrl: string
  youtubeUrl: string
  stripePriceId: string
}

export type PublicEvent = {
  id: string
  title: string
  slug: string
  subtitle: string
  type: EventType
  status: EventStatus
  statusNote: string
  isExample: boolean
  startAt: string
  endAt: string | null
  allDay: boolean
  format: EventFormat
  venueName: string
  venueAddress: string
  venueCity: string
  heroImageUrl: string
  heroImageAlt: string
  photo2Url: string
  photo2Alt: string
  photo2Caption: string
  photo3Url: string
  photo3Alt: string
  photo3Caption: string
  venuePhoto1Url: string
  venuePhoto1Alt: string
  venuePhoto2Url: string
  venuePhoto2Alt: string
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
  spotsLeft: number | null
  ctaLabel: string
  registrationMode: RegistrationMode
  externalUrl: string
  gallery: GalleryItem[]
  testimonials: Testimonial[]
  seoTitle: string
  seoDescription: string
  ogImageUrl: string
  youtubeId: string
  isPast: boolean
  updatedAt: string
}

export type ActionState = {
  error?: string
  fieldErrors?: Record<string, string>
  message?: string
}
