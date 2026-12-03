"use server"

import { Prisma } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { copy } from "@/lib/copy"
import { db } from "@/lib/db"
import { parseEventForm, type ParsedEvent } from "@/lib/event-schema"
import { uniqueSlug } from "@/lib/events"
import { slugify } from "@/lib/slug"
import type { ActionState } from "@/lib/types"

async function requireAdmin() {
  const session = await auth()
  if (!session?.user) redirect("/admin/login")
}

function toData(event: ParsedEvent): Prisma.EventCreateInput {
  return {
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
    onlineLink: event.onlineLink,
    heroImageUrl: event.heroImageUrl,
    heroImageAlt: event.heroImageAlt,
    shortPitch: event.shortPitch,
    about: event.about,
    programme: event.programme,
    whatToBring: event.whatToBring,
    facilitators: event.facilitators,
    priceLabel: event.priceLabel,
    priceDetails: event.priceDetails,
    priceAmountCents: event.priceAmountCents,
    donationMinCents: event.donationMinCents,
    donationMaxCents: event.donationMaxCents,
    capacity: event.capacity,
    ctaLabel: event.ctaLabel,
    registrationMode: event.registrationMode,
    externalUrl: event.externalUrl,
    gallery: event.gallery,
    testimonials: event.testimonials,
    seoTitle: event.seoTitle,
    seoDescription: event.seoDescription,
    ogImageUrl: event.ogImageUrl,
  }
}

function refresh(slug: string) {
  revalidatePath("/")
  revalidatePath(`/eventos/${slug}`)
  revalidatePath("/sitemap.xml")
}

export async function saveEvent(id: string | null, _prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin()
  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors }

  const taken = await db().event.findFirst({
    where: { slug: parsed.data.slug, NOT: id ? { id } : undefined },
    select: { id: true },
  })
  if (taken) return { fieldErrors: { slug: copy.validation.slugTaken } }

  try {
    if (id) {
      const existing = await db().event.findUnique({ where: { id }, select: { slug: true } })
      if (!existing) return { error: copy.validation.generic }
      await db().event.update({ where: { id }, data: toData(parsed.data) })
      refresh(existing.slug)
      refresh(parsed.data.slug)
      redirect(`/admin/eventos/${id}?guardado=1`)
    }
    const created = await db().event.create({ data: toData(parsed.data) })
    refresh(created.slug)
    redirect(`/admin/eventos/${created.id}?guardado=1`)
  } catch (error) {
    if (isRedirect(error)) throw error
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { slug: copy.validation.slugTaken } }
    }
    console.error("save event failed")
    return { error: copy.validation.generic }
  }
}

export async function duplicateEvent(id: string) {
  await requireAdmin()
  const event = await db().event.findUnique({ where: { id } })
  if (!event) redirect("/admin")
  const slug = await uniqueSlug(slugify(`${event.slug}-copia`))
  const copyTitle = `${event.title} (cópia)`.slice(0, 80)
  const created = await db().event.create({
    data: {
      title: copyTitle,
      slug,
      subtitle: event.subtitle,
      type: event.type,
      status: "draft",
      statusNote: event.statusNote,
      isExample: false,
      startAt: event.startAt,
      endAt: event.endAt,
      allDay: event.allDay,
      format: event.format,
      venueName: event.venueName,
      venueAddress: event.venueAddress,
      venueCity: event.venueCity,
      onlineLink: event.onlineLink,
      heroImageUrl: event.heroImageUrl,
      heroImageAlt: event.heroImageAlt,
      shortPitch: event.shortPitch,
      about: event.about,
      programme: event.programme ?? [],
      whatToBring: event.whatToBring,
      facilitators: event.facilitators ?? [],
      priceLabel: event.priceLabel,
      priceDetails: event.priceDetails,
      priceAmountCents: event.priceAmountCents,
      donationMinCents: event.donationMinCents,
      donationMaxCents: event.donationMaxCents,
      capacity: event.capacity,
      ctaLabel: event.ctaLabel,
      registrationMode: event.registrationMode,
      externalUrl: event.externalUrl,
      gallery: event.gallery ?? [],
      testimonials: event.testimonials ?? [],
      seoTitle: event.seoTitle,
      seoDescription: event.seoDescription,
      ogImageUrl: event.ogImageUrl,
    },
  })
  redirect(`/admin/eventos/${created.id}`)
}

export async function deleteEvent(id: string) {
  await requireAdmin()
  const event = await db().event.findUnique({ where: { id }, select: { slug: true } })
  if (event) {
    await db().event.delete({ where: { id } })
    refresh(event.slug)
  }
  redirect("/admin")
}

function isRedirect(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
}
