import "server-only"
import Stripe from "stripe"

/** Stable label so these Checkout sessions can be compared in the Stripe Dashboard. */
export const STRIPE_INTEGRATION_ID = "catia-eventos-mkwxplrq"

let client: Stripe | null = null

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  if (!client) client = new Stripe(key)
  return client
}
