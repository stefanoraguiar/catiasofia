import "server-only"
import Stripe from "stripe"

export { STRIPE_INTEGRATION_ID } from "@/lib/stripe-label"

let client: Stripe | null = null

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  if (!client) client = new Stripe(key)
  return client
}
