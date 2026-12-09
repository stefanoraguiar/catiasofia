import { STRIPE_INTEGRATION_ID } from "@/lib/stripe-label"

export type CheckoutLineInput = {
  registrationMode: string
  stripePriceId: string
  title: string
  subtitle: string
  amountCents: number
}

export type CheckoutSessionInput = CheckoutLineInput & {
  slug: string
  email: string
  name: string
  phone: string
  successUrl: string
  cancelUrl: string
  idempotencyKey: string
}

type SessionParams = {
  mode: "payment"
  customer_email: string
  client_reference_id: string
  phone_number_collection: { enabled: true }
  metadata: { eventSlug: string; attendeeName: string; attendeeEmail: string; phone: string }
  payment_intent_data: {
    description: string
    metadata: { eventSlug: string; attendeeName: string; attendeeEmail: string; phone: string }
  }
  locale: "pt"
  integration_identifier: string
  success_url: string
  cancel_url: string
  line_items: Array<
    | { quantity: number; price: string }
    | {
        quantity: number
        price_data: {
          currency: "eur"
          unit_amount: number
          product_data: { name: string; description?: string }
        }
      }
  >
}

export type CheckoutClient = {
  checkout: {
    sessions: {
      create: (params: SessionParams, options?: { idempotencyKey?: string }) => Promise<{ url: string | null }>
    }
  }
}

/** Fixed paid events can charge a dashboard price. Donations keep the amount the visitor chose. */
export function checkoutLineItem(input: CheckoutLineInput): SessionParams["line_items"][number] {
  if (input.registrationMode === "paid" && input.stripePriceId) {
    return { quantity: 1, price: input.stripePriceId }
  }
  return {
    quantity: 1,
    price_data: {
      currency: "eur",
      unit_amount: input.amountCents,
      product_data: {
        name: input.title.slice(0, 120),
        description: input.subtitle.slice(0, 300) || undefined,
      },
    },
  }
}

export function checkoutSessionParams(input: CheckoutSessionInput): SessionParams {
  const metadata = {
    eventSlug: input.slug,
    attendeeName: input.name,
    attendeeEmail: input.email,
    phone: input.phone,
  }
  return {
    mode: "payment",
    customer_email: input.email,
    client_reference_id: input.slug,
    phone_number_collection: { enabled: true },
    metadata,
    payment_intent_data: {
      description: input.title.slice(0, 200),
      metadata,
    },
    locale: "pt",
    integration_identifier: STRIPE_INTEGRATION_ID,
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    line_items: [checkoutLineItem(input)],
  }
}

export async function createCheckoutSession(client: CheckoutClient, input: CheckoutSessionInput) {
  return client.checkout.sessions.create(checkoutSessionParams(input), { idempotencyKey: input.idempotencyKey })
}
