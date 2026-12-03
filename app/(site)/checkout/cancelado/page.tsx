import type { Metadata } from "next"
import Link from "next/link"
import { copy } from "@/lib/copy"
import { CONTACT_PAGE } from "@/lib/site"

export const metadata: Metadata = { title: copy.checkout.cancelTitle, robots: { index: false } }

export default async function CancelPage({
  searchParams,
}: {
  searchParams: Promise<{ evento?: string }>
}) {
  const params = await searchParams
  const slug = params.evento && /^[a-z0-9-]+$/.test(params.evento) ? params.evento : ""
  return (
    <main id="conteudo" className="mx-auto max-w-2xl px-4 py-20 md:px-6">
      <h1 className="font-serif text-5xl">{copy.checkout.cancelTitle}</h1>
      <p className="mt-5 text-lg leading-relaxed">{copy.checkout.cancelLead}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {slug ? (
          <Link className="btn" href={`/eventos/${slug}`}>
            {copy.checkout.back}
          </Link>
        ) : null}
        <a className="btn btn-ghost" href={CONTACT_PAGE}>
          {copy.nav.talk}
        </a>
      </div>
    </main>
  )
}
