import "server-only"
import { cache } from "react"
import type Stripe from "stripe"
import { mapSession, sessionsForSlug, type Participant, type StripeSessionShape } from "@/lib/participant-map"
import { getStripe } from "@/lib/stripe"

export type { Participant }

const LOOKBACK_SECONDS = 60 * 60 * 24 * 365 * 2
const PAGE_SIZE = 100
const MAX_PAGES = 20

function toShape(session: Stripe.Checkout.Session): StripeSessionShape {
  return {
    id: session.id,
    payment_status: session.payment_status,
    status: session.status,
    amount_total: session.amount_total,
    currency: session.currency,
    created: session.created,
    customer_email: session.customer_email,
    customer_details: session.customer_details,
    metadata: session.metadata,
  }
}

/** One list per request, shared by the participants page and the places count. */
const listCompleteSessions = cache(async (): Promise<StripeSessionShape[] | null> => {
  const stripe = getStripe()
  if (!stripe) return null
  const created = { gte: Math.floor(Date.now() / 1000) - LOOKBACK_SECONDS }
  const collected: StripeSessionShape[] = []
  let startingAfter: string | undefined
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const list = await stripe.checkout.sessions.list({
      status: "complete",
      limit: PAGE_SIZE,
      created,
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    })
    collected.push(...list.data.map(toShape))
    if (!list.has_more) break
    const last = list.data.at(-1)
    if (!last) break
    startingAfter = last.id
  }
  return collected
})

export async function participantsForEvent(slug: string): Promise<{ participants: Participant[] } | { missing: true } | { error: true }> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { participants: [] }
  if (!process.env.STRIPE_SECRET_KEY) return { missing: true }
  try {
    const sessions = await listCompleteSessions()
    if (!sessions) return { missing: true }
    return {
      participants: sessionsForSlug(sessions, slug).map(mapSession).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }
  } catch {
    console.error("stripe participants list failed")
    return { error: true }
  }
}

export async function paidPlaces(slug: string) {
  const result = await participantsForEvent(slug)
  if (!("participants" in result)) return null
  return result.participants.filter((person) => person.paid).length
}
