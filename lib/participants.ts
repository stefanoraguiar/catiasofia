import "server-only"
import { mapSession, type Participant, type StripeSessionShape } from "@/lib/participant-map"
import { getStripe } from "@/lib/stripe"

export type { Participant }

async function searchSessions(slug: string) {
  const stripe = getStripe()
  if (!stripe) return null
  const query = `metadata['eventSlug']:'${slug}'`
  const collected: StripeSessionShape[] = []
  let page: string | undefined
  for (let i = 0; i < 10; i += 1) {
    const params = new URLSearchParams({ query, limit: "100" })
    if (page) params.set("page", page)
    const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/search?${params}`, {
      headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
      cache: "no-store",
    })
    if (!response.ok) return { error: response.status }
    const body = (await response.json()) as { data: StripeSessionShape[]; has_more: boolean; next_page: string | null }
    collected.push(...body.data)
    if (!body.has_more || !body.next_page) break
    page = body.next_page
  }
  return { sessions: collected }
}

export async function participantsForEvent(slug: string): Promise<{ participants: Participant[] } | { missing: true } | { error: true }> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { participants: [] }
  if (!process.env.STRIPE_SECRET_KEY) return { missing: true }
  const result = await searchSessions(slug)
  if (!result) return { missing: true }
  if ("error" in result) return { error: true }
  return {
    participants: result.sessions.map(mapSession).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  }
}

export async function paidPlaces(slug: string) {
  const result = await participantsForEvent(slug)
  if (!("participants" in result)) return null
  return result.participants.filter((person) => person.paid).length
}
