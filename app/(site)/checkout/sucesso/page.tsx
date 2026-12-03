import type { Metadata } from "next"
import Link from "next/link"
import { copy } from "@/lib/copy"
import { db } from "@/lib/db"

export const metadata: Metadata = { title: copy.checkout.successTitle, robots: { index: false } }

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ inscricao?: string; session_id?: string }>
}) {
  const params = await searchParams
  const registration = await findRegistration(params.inscricao, params.session_id)
  const confirmed = registration?.status === "confirmed"
  const showLink =
    confirmed &&
    registration.event.onlineLink &&
    registration.event.format !== "presencial"

  return (
    <main id="conteudo" className="mx-auto max-w-2xl px-4 py-20 md:px-6">
      <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.meta.siteName}</p>
      <h1 className="mt-3 font-serif text-5xl">
        {registration ? (confirmed ? copy.checkout.successTitle : copy.checkout.pendingTitle) : copy.checkout.missing}
      </h1>
      <p className="mt-5 text-lg leading-relaxed">
        {registration
          ? confirmed
            ? registration.amountCents
              ? copy.checkout.successPaid
              : copy.checkout.successFree
            : copy.checkout.pendingLead
          : copy.checkout.missing}
      </p>
      {confirmed ? <p className="mt-4 font-serif text-2xl italic">{copy.checkout.successLead}</p> : null}
      {confirmed && registration.amountCents ? <p className="mt-4 text-sm text-muted">{copy.checkout.stripeReceipt}</p> : null}
      {showLink ? (
        <div className="mt-8 rounded-3xl border border-line bg-card p-6">
          <p className="font-medium">{copy.checkout.onlineLabel}</p>
          <p className="mt-1 text-sm text-muted">{copy.checkout.onlineHelp}</p>
          <a className="mt-4 inline-block underline" href={registration.event.onlineLink}>
            {registration.event.onlineLink}
          </a>
        </div>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        {registration ? (
          <Link className="btn" href={`/eventos/${registration.event.slug}`}>
            {copy.checkout.back}
          </Link>
        ) : null}
        <Link className="btn btn-ghost" href="/">
          {copy.checkout.home}
        </Link>
      </div>
    </main>
  )
}

async function findRegistration(token?: string, sessionId?: string) {
  try {
    if (token) {
      return db().registration.findUnique({ where: { accessToken: token }, include: { event: true } })
    }
    if (sessionId) {
      return db().registration.findUnique({ where: { stripeSessionId: sessionId }, include: { event: true } })
    }
  } catch {
    return null
  }
  return null
}
