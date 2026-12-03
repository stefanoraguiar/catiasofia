import "server-only"
import type Stripe from "stripe"
import { db } from "@/lib/db"

function paymentIntentId(session: Stripe.Checkout.Session) {
  if (!session.payment_intent) return null
  return typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent.id
}

export function registrationIdFromSession(session: Stripe.Checkout.Session) {
  return session.client_reference_id || session.metadata?.registrationId || null
}

/** Fulfillment runs only from the webhook, and only after Stripe reports the payment as paid. */
export async function fulfillCheckoutSession(session: Stripe.Checkout.Session) {
  if (session.payment_status === "unpaid") return
  const registrationId = registrationIdFromSession(session)
  if (!registrationId) return
  await db().registration.updateMany({
    where: { id: registrationId, status: { not: "confirmed" } },
    data: {
      status: "confirmed",
      amountCents: session.amount_total ?? undefined,
      stripeSessionId: session.id,
      stripePaymentIntentId: paymentIntentId(session),
    },
  })
}

export async function failCheckoutSession(session: Stripe.Checkout.Session) {
  const registrationId = registrationIdFromSession(session)
  if (!registrationId) return
  await db().registration.updateMany({
    where: { id: registrationId, status: "pending" },
    data: {
      status: "failed",
      stripeSessionId: session.id,
    },
  })
}
