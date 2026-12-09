"use server"

import { redirect } from "next/navigation"
import { z } from "zod"
import { copy } from "@/lib/copy"
import { isPastEvent } from "@/lib/dates"
import { readPublishedEvent } from "@/lib/content"
import { limits } from "@/lib/limits"
import { eurosToCents, isAllowedAmount } from "@/lib/money"
import { paidPlaces } from "@/lib/participants"
import { normalizePhone } from "@/lib/phone"
import { siteUrl } from "@/lib/site"
import { getStripe, STRIPE_INTEGRATION_ID } from "@/lib/stripe"
import type { ActionState } from "@/lib/types"

const personSchema = z.object({
  name: z.string().trim().min(2, copy.validation.name).max(limits.personName),
  email: z.string().trim().email(copy.validation.email).max(limits.email),
  phone: z.string().trim().max(limits.phone).refine((value) => normalizePhone(value) !== null, copy.validation.phone),
  consent: z.literal("true", { error: copy.validation.consent }),
})

export async function startCheckout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("website") ?? "").trim()) return { message: copy.checkout.successLead }
  const parsed = personSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    consent: formData.get("consent"),
  })
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form")
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { fieldErrors }
  }

  const slug = String(formData.get("slug") ?? "")
  const event = await readPublishedEvent(slug)
  if (!event || !["published", "postponed"].includes(event.status)) return { error: copy.validation.closed }
  if (isPastEvent({ startAt: new Date(event.startAt), endAt: event.endAt ? new Date(event.endAt) : null, allDay: event.allDay })) {
    return { error: copy.validation.closed }
  }
  if (event.registrationMode !== "paid" && event.registrationMode !== "donation") return { error: copy.validation.closed }

  let amountCents: number | null = null
  if (event.registrationMode === "paid") {
    amountCents = event.priceAmountCents
    if (amountCents == null || !isAllowedAmount(amountCents)) return { error: copy.validation.priceAmount }
  } else {
    const cents = eurosToCents(String(formData.get("amount") ?? ""))
    if (
      cents == null ||
      event.donationMinCents == null ||
      event.donationMaxCents == null ||
      cents < event.donationMinCents ||
      cents > event.donationMaxCents
    ) {
      return { fieldErrors: { amount: copy.validation.amountRange } }
    }
    amountCents = cents
  }

  const stripe = getStripe()
  if (!stripe) return { error: copy.validation.stripeMissing }
  if (event.capacity != null) {
    const taken = await paidPlaces(slug)
    if (taken != null && taken >= event.capacity) return { error: copy.register.full }
  }

  const email = parsed.data.email.toLowerCase()
  const phone = normalizePhone(parsed.data.phone) ?? ""
  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: email,
        client_reference_id: event.slug,
        phone_number_collection: { enabled: true },
        metadata: {
          eventSlug: event.slug,
          attendeeName: parsed.data.name,
          attendeeEmail: email,
          phone,
        },
        payment_intent_data: {
          description: event.title.slice(0, 200),
          metadata: {
            eventSlug: event.slug,
            attendeeName: parsed.data.name,
            attendeeEmail: email,
            phone,
          },
        },
        locale: "pt",
        integration_identifier: STRIPE_INTEGRATION_ID,
        success_url: `${siteUrl()}/checkout/sucesso?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl()}/checkout/cancelado?evento=${event.slug}`,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "eur",
              unit_amount: amountCents,
              product_data: {
                name: event.title.slice(0, 120),
                description: event.subtitle.slice(0, 300) || undefined,
              },
            },
          },
        ],
      },
      { idempotencyKey: `checkout_${event.slug}_${email}_${phone}_${amountCents}_${Math.floor(Date.now() / 60000)}` },
    )
    if (!session.url) return { error: copy.validation.generic }
    redirect(session.url)
  } catch (error) {
    if (isRedirect(error)) throw error
    console.error("stripe checkout failed")
    return { error: copy.validation.generic }
  }
}

function isRedirect(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
}
