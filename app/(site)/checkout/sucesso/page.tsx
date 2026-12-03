import type { Metadata } from "next"
import Link from "next/link"
import { copy } from "@/lib/copy"
import { getStoredPublicEvent } from "@/lib/events"
import { getStripe } from "@/lib/stripe"

export const metadata: Metadata = { title: copy.checkout.successTitle, robots: { index: false } }

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const params = await searchParams
  const sessionId = params.session_id ?? ""
  const stripe = getStripe()
  const session = stripe && sessionId ? await stripe.checkout.sessions.retrieve(sessionId).catch(() => null) : null
  const slug = session?.metadata?.eventSlug || session?.client_reference_id || ""
  const event = slug ? getStoredPublicEvent(slug) : null
  const paid = session?.payment_status === "paid"
  const showLink = Boolean(paid && event && event.onlineLink && event.format !== "presencial")

  return (
    <main id="conteudo" className="mx-auto max-w-2xl px-4 py-20 md:px-6">
      <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.meta.siteName}</p>
      <h1 className="mt-3 font-serif text-5xl">{session ? (paid ? copy.checkout.successTitle : copy.checkout.pendingTitle) : copy.checkout.missing}</h1>
      <p className="mt-5 text-lg leading-relaxed">
        {session ? (paid ? copy.checkout.successPaid : copy.checkout.pendingLead) : copy.checkout.missing}
      </p>
      {paid ? <p className="mt-4 font-serif text-2xl italic">{copy.checkout.successLead}</p> : null}
      {paid ? <p className="mt-4 text-sm text-muted">{copy.checkout.stripeReceipt}</p> : null}
      {showLink && event ? (
        <div className="mt-8 rounded-3xl border border-line bg-card p-6">
          <p className="font-medium">{copy.checkout.onlineLabel}</p>
          <p className="mt-1 text-sm text-muted">{copy.checkout.onlineHelp}</p>
          <a className="mt-4 inline-block underline" href={event.onlineLink}>{event.onlineLink}</a>
        </div>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        {event ? <Link className="btn" href={`/eventos/${event.slug}`}>{copy.checkout.back}</Link> : null}
        <Link className="btn btn-ghost" href="/">{copy.checkout.home}</Link>
      </div>
    </main>
  )
}
