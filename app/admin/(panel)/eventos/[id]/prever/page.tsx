import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { EventTemplate } from "@/components/event-template"
import { copy } from "@/lib/copy"
import { db } from "@/lib/db"
import { takenByEvent, toPublicEvent } from "@/lib/events"

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const event = await db().event.findUnique({ where: { id } })
  if (!event) notFound()
  const counts = await takenByEvent([event.id])
  return (
    <main id="conteudo" className="-mx-4 md:-mx-0">
      <p className="mb-4 px-4 text-sm md:px-0">
        <Link className="underline" href={`/admin/eventos/${event.id}`}>
          {copy.admin.back}
        </Link>
      </p>
      <EventTemplate event={toPublicEvent(event, counts.get(event.id) ?? 0)} preview />
    </main>
  )
}
