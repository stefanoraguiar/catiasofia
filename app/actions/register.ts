"use server"

import { randomBytes } from "node:crypto"
import { redirect } from "next/navigation"
import { z } from "zod"
import { copy } from "@/lib/copy"
import { isPastEvent } from "@/lib/dates"
import { db } from "@/lib/db"
import { countTaken } from "@/lib/events"
import { limits } from "@/lib/limits"
import { eurosToCents, isAllowedAmount } from "@/lib/money"
import { siteUrl } from "@/lib/site"
import { getStripe, STRIPE_INTEGRATION_ID } from "@/lib/stripe"
import type { ActionState } from "@/lib/types"

const personSchema = z.object({
  name: z.string().trim().min(2, copy.validation.name).max(limits.personName),
  email: z.string().trim().email(copy.validation.email).max(limits.email),
  phone: z.string().trim().max(limits.phone),
  note: z.string().trim().max(limits.note),
  consent: z.literal("true", { error: copy.validation.consent }),
})

export async function register(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { message: copy.checkout.successFree }
  }

  const parsedPerson = personSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? "",
    note: formData.get("note") ?? "",
    consent: formData.get("consent"),
  })
  if (!parsedPerson.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsedPerson.error.issues) {
      const key = issue.path.join(".") || "form"
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return { fieldErrors }
  }

  const slug = String(formData.get("slug") ?? "")
  const event = await db().event.findUnique({ where: { slug } })
  if (!event || !["published", "postponed"].includes(event.status) || isPastEvent(event)) {
    return { error: copy.validation.closed }
  }
  if (event.registrationMode === "external") return { error: copy.validation.closed }

  const email = parsedPerson.data.email.toLowerCase()
  let amountCents: number | null = null
  if (event.registrationMode === "paid") {
    amountCents = event.priceAmountCents
    if (amountCents == null || !isAllowedAmount(amountCents)) return { error: copy.validation.priceAmount }
  }
  if (event.registrationMode === "donation") {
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

  let registration
  try {
    registration = await db().$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM events WHERE id = ${event.id} FOR UPDATE`
      const fresh = await tx.event.findUnique({ where: { id: event.id } })
      if (!fresh || !["published", "postponed"].includes(fresh.status) || isPastEvent(fresh)) {
        throw new Error("closed")
      }
      const taken = await countTaken(tx, fresh.id)
      if (fresh.capacity != null && taken >= fresh.capacity) throw new Error("full")
      const existing = await tx.registration.findFirst({
        where: { eventId: fresh.id, email, status: "confirmed" },
      })
      if (existing) throw new Error("duplicate")
      return tx.registration.create({
        data: {
          eventId: fresh.id,
          name: parsedPerson.data.name,
          email,
          phone: parsedPerson.data.phone,
          note: parsedPerson.data.note,
          status: fresh.registrationMode === "free" ? "confirmed" : "pending",
          amountCents,
          accessToken: randomBytes(24).toString("hex"),
        },
      })
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    if (message === "full") return { error: copy.register.full }
    if (message === "duplicate") return { error: copy.validation.duplicate }
    if (message === "closed") return { error: copy.validation.closed }
    console.error("registration failed")
    return { error: copy.validation.generic }
  }

  if (event.registrationMode === "free") {
    redirect(`/checkout/sucesso?inscricao=${registration.accessToken}`)
  }

  const stripe = getStripe()
  if (!stripe || amountCents == null) {
    await db().registration.update({ where: { id: registration.id }, data: { status: "failed" } })
    return { error: copy.validation.stripeMissing }
  }

  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: email,
        client_reference_id: registration.id,
        metadata: {
          registrationId: registration.id,
          eventId: event.id,
        },
        locale: "pt",
        integration_identifier: STRIPE_INTEGRATION_ID,
        expires_at: Math.floor(Date.now() / 1000) + 35 * 60,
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
      { idempotencyKey: `checkout_${registration.id}` },
    )
    if (!session.url) throw new Error("missing checkout url")
    await db().registration.update({
      where: { id: registration.id },
      data: { stripeSessionId: session.id },
    })
    redirect(session.url)
  } catch (error) {
    if (isRedirect(error)) throw error
    console.error("stripe checkout failed")
    await db().registration.update({
      where: { id: registration.id },
      data: { status: "failed" },
    })
    return { error: copy.validation.generic }
  }
}

function isRedirect(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
}
