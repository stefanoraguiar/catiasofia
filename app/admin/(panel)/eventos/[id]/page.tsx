import Link from "next/link"
import { notFound } from "next/navigation"
import { duplicateEvent } from "@/app/actions/admin"
import { ConfirmDelete } from "@/components/admin/confirm-delete"
import { EventForm } from "@/components/admin/event-form"
import { copy } from "@/lib/copy"
import { db } from "@/lib/db"
import { formValuesFromEvent } from "@/lib/event-schema"

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ guardado?: string }>
}) {
  const { id } = await params
  const query = await searchParams
  const event = await db().event.findUnique({ where: { id } })
  if (!event) notFound()
  return (
    <main id="conteudo">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{copy.admin.edit}</p>
          <h1 className="font-serif text-4xl md:text-5xl">{event.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="text-sm underline" href={`/admin/eventos/${event.id}/prever`}>
            {copy.admin.preview}
          </Link>
          {event.status !== "draft" ? (
            <Link className="text-sm underline" href={`/eventos/${event.slug}`}>
              {copy.admin.viewPage}
            </Link>
          ) : null}
          <Link className="text-sm underline" href={`/admin/eventos/${event.id}/inscricoes`}>
            {copy.admin.registrations}
          </Link>
          <form action={duplicateEvent.bind(null, event.id)}>
            <button className="text-sm underline" type="submit">
              {copy.admin.duplicate}
            </button>
          </form>
          <ConfirmDelete id={event.id} />
        </div>
      </div>
      <EventForm eventId={event.id} initial={formValuesFromEvent(event)} saved={query.guardado === "1"} />
    </main>
  )
}
