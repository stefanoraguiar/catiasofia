import Link from "next/link"
import { copy } from "@/lib/copy"
import { listEvents } from "@/lib/content"
import { formatShortWhen } from "@/lib/dates"

export const dynamic = "force-dynamic"

export default async function AdminHomePage() {
  const events = await listEvents()
  return (
    <main id="conteudo">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-5xl">{copy.admin.events}</h1>
          <p className="mt-3 max-w-xl text-muted">{copy.admin.listLead}</p>
        </div>
        <Link className="btn" href="/admin/eventos/novo">{copy.admin.new}</Link>
      </div>
      {events.length === 0 ? <p className="mt-10">{copy.admin.empty}</p> : (
        <ul className="mt-8 space-y-4">
          {events.map(({ event }) => (
            <li key={event.slug} className="rounded-3xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-button text-[0.68rem] uppercase tracking-[0.16em] text-muted">
                    {copy.status[event.status]} · {copy.modes[event.registrationMode]}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl">{event.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {formatShortWhen(new Date(event.startAt), event.allDay)}
                    {event.venueCity ? ` · ${event.venueCity}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 text-sm">
                  <Link className="underline" href={`/admin/eventos/${event.slug}`}>{copy.admin.edit}</Link>
                  <Link className="underline" href={`/admin/eventos/${event.slug}/participantes`}>{copy.admin.registrations}</Link>
                  {event.status !== "draft" ? (
                    <Link className="underline" href={`/eventos/${event.slug}`}>{copy.admin.viewPage}</Link>
                  ) : (
                    <Link className="underline" href={`/admin/eventos/${event.slug}/prever`}>{copy.admin.preview}</Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
