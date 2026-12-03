import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { EventTemplate } from "@/components/event-template"
import { copy } from "@/lib/copy"
import { readEvent } from "@/lib/content"
import { toPublicEvent } from "@/lib/events"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const file = await readEvent(slug)
  if (!file) notFound()
  return (
    <main id="conteudo" className="-mx-4 md:-mx-0">
      <p className="mb-4 px-4 text-sm md:px-0">
        <Link className="underline" href={`/admin/eventos/${file.event.slug}`}>{copy.admin.back}</Link>
      </p>
      <EventTemplate event={toPublicEvent(file.event)} preview freeSignupAction={process.env.FREE_SIGNUP_FORM_ACTION || null} />
    </main>
  )
}
