export type Participant = {
  id: string
  name: string
  email: string
  phone: string
  amountCents: number | null
  currency: string
  status: string
  paid: boolean
  createdAt: string
}

export type StripeSessionShape = {
  id: string
  payment_status: string | null
  status: string | null
  amount_total: number | null
  currency: string | null
  created: number
  customer_email: string | null
  customer_details: { name?: string | null; email?: string | null; phone?: string | null } | null
  metadata: Record<string, string> | null
}

export function countsAsPlace(session: { payment_status: string | null; status: string | null }) {
  return session.status === "complete" && session.payment_status === "paid"
}

export function sessionsForSlug(sessions: StripeSessionShape[], slug: string) {
  return sessions.filter((session) => session.metadata?.eventSlug === slug)
}

export function mapSession(session: StripeSessionShape): Participant {
  return {
    id: session.id,
    name: session.metadata?.attendeeName || session.customer_details?.name || "",
    email: session.metadata?.attendeeEmail || session.customer_details?.email || session.customer_email || "",
    phone: session.customer_details?.phone?.trim() || session.metadata?.phone?.trim() || "",
    amountCents: session.amount_total,
    currency: session.currency || "eur",
    status: session.payment_status || session.status || "",
    paid: countsAsPlace(session),
    createdAt: new Date(session.created * 1000).toISOString(),
  }
}
