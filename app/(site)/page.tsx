import Image from "next/image"
import Link from "next/link"
import { EventCard } from "@/components/event-card"
import { NewsletterBlock } from "@/components/newsletter-block"
import { copy } from "@/lib/copy"
import { formatEventWhen } from "@/lib/dates"
import { listPublicEvents } from "@/lib/events"
import type { PublicEvent } from "@/lib/types"

export const revalidate = 3600

export default function HomePage() {
  const events = listPublicEvents()
  const upcoming = events.filter((event) => !event.isPast)
  const past = events.filter((event) => event.isPast).reverse()
  const featured = upcoming.find((event) => event.status === "published") ?? upcoming[0]
  const rest = upcoming.filter((event) => event.id !== featured?.id)
  const newsletterAction = process.env.NEWSLETTER_FORM_ACTION || null

  return (
    <main id="conteudo">
      {featured ? (
        <Featured event={featured} />
      ) : (
        <section className="mx-auto max-w-3xl px-4 py-20 md:px-6 md:py-28">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.home.kicker}</p>
          <h1 className="mt-3 font-serif text-5xl leading-tight md:text-6xl">{copy.home.emptyTitle}</h1>
          <p className="mt-5 text-lg leading-relaxed">{copy.home.emptyLead}</p>
          <div className="mt-8 rounded-3xl border border-line bg-card p-6">
            <NewsletterBlock action={newsletterAction} />
          </div>
        </section>
      )}

      <section id="encontros" className="mx-auto max-w-6xl px-4 py-12 md:px-6">
        {featured ? (
          <div className="mb-8 max-w-2xl">
            <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.home.kicker}</p>
            <h2 className="mt-2 font-serif text-4xl md:text-5xl">{rest.length > 0 ? copy.home.upcoming : copy.home.title}</h2>
            {rest.length === 0 ? <p className="mt-4 leading-relaxed text-muted">{copy.home.lead}</p> : null}
          </div>
        ) : null}
        {rest.length > 0 ? (
          <ul className="grid gap-6 md:grid-cols-2">
            {rest.map((event) => (
              <li key={event.id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section id="memoria" className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <h2 className="font-serif text-4xl md:text-5xl">{copy.home.memory}</h2>
        {past.length === 0 ? <p className="mt-4 max-w-xl text-muted">{copy.home.memoryEmpty}</p> : (
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {past.map((event) => (
              <li key={event.id}>
                <EventCard event={event} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {featured ? (
        <section className="mx-auto max-w-3xl px-4 py-16 md:px-6">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.newsletter.kicker}</p>
          <NewsletterBlock id="avisa-me-home" action={newsletterAction} />
        </section>
      ) : null}
    </main>
  )
}

function Featured({ event }: { event: PublicEvent }) {
  const when = formatEventWhen(new Date(event.startAt), event.endAt ? new Date(event.endAt) : null, event.allDay)
  return (
    <section className="mx-auto grid max-w-6xl gap-0 px-4 py-8 md:grid-cols-2 md:px-6 md:py-12">
      <div className="relative min-h-72 overflow-hidden rounded-t-3xl bg-ink md:rounded-l-3xl md:rounded-tr-none">
        {event.heroImageUrl ? (
          <Image src={event.heroImageUrl} alt={event.heroImageAlt || ""} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" unoptimized />
        ) : null}
      </div>
      <div className="flex flex-col justify-center rounded-b-3xl bg-ink px-6 py-10 text-white md:rounded-r-3xl md:rounded-bl-none md:px-10">
        <p className="font-button text-xs uppercase tracking-[0.22em] text-blush">{copy.types[event.type]}</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">{event.title}</h1>
        {event.subtitle ? <p className="mt-4 text-white/80">{event.subtitle}</p> : null}
        <p className="mt-4 text-sm text-white/75">
          {when}
          {event.venueCity ? ` · ${event.venueCity}` : ""}
        </p>
        {event.isExample ? <p className="mt-4 text-sm text-blush">{copy.event.example}</p> : null}
        <div className="mt-8">
          <Link className="btn btn-blush" href={`/eventos/${event.slug}`}>{copy.home.featuredCta}</Link>
        </div>
      </div>
    </section>
  )
}
