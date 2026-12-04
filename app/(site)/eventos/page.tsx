import { EventCard } from "@/components/event-card"
import { copy } from "@/lib/copy"
import { listPublicEvents } from "@/lib/events"

export const revalidate = 3600

export const metadata = {
  title: copy.nav.events,
  description: copy.home.lead,
}

export default function EventsPage() {
  const events = listPublicEvents()
  const upcoming = events.filter((event) => !event.isPast)
  const past = events.filter((event) => event.isPast).reverse()

  return (
    <main id="conteudo" className="mx-auto max-w-6xl px-4 py-12 md:px-6">
      <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.home.kicker}</p>
      <h1 className="mt-2 font-serif text-5xl">{copy.home.upcoming}</h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-muted">{copy.home.lead}</p>
      {upcoming.length === 0 ? (
        <p className="mt-10 max-w-xl font-serif text-3xl">{copy.home.emptyTitle}</p>
      ) : (
        <ul id="encontros" className="mt-10 grid gap-6 md:grid-cols-2">
          {upcoming.map((event) => (
            <li key={event.slug}>
              <EventCard event={event} />
            </li>
          ))}
        </ul>
      )}

      <section id="memoria" className="mt-16">
        <h2 className="font-serif text-4xl md:text-5xl">{copy.home.memory}</h2>
        {past.length === 0 ? (
          <p className="mt-4 max-w-xl text-muted">{copy.home.memoryEmpty}</p>
        ) : (
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {past.map((event) => (
              <li key={event.slug}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
