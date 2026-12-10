import Image from "next/image"
import Link from "next/link"
import { copy } from "@/lib/copy"
import { formatShortWhen } from "@/lib/dates"
import { formatEuro, formatPriceLabel } from "@/lib/money"
import type { PublicEvent } from "@/lib/types"

export function EventCard({ event }: { event: PublicEvent }) {
  const when = formatShortWhen(new Date(event.startAt), event.allDay)
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-card">
      <Link href={`/eventos/${event.slug}`} className="relative block aspect-[4/3] bg-ink">
        {event.heroImageUrl ? (
          <Image
            src={event.heroImageUrl}
            alt={event.heroImageAlt || ""}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            unoptimized
          />
        ) : (
          <span className="sr-only">{event.title}</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="font-button text-[0.68rem] uppercase tracking-[0.2em] text-muted">
          {copy.types[event.type]}
          {event.status !== "published" ? ` · ${copy.status[event.status]}` : ""}
        </p>
        <h3 className="font-serif text-3xl leading-tight">
          <Link href={`/eventos/${event.slug}`} className="underline-offset-4 hover:underline">
            {event.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {when}
          {event.venueCity ? ` · ${event.venueCity}` : ""}
        </p>
        {formatPriceLabel(event.priceLabel) || event.priceAmountCents != null ? (
          <p className="font-serif text-2xl">{formatPriceLabel(event.priceLabel) || formatEuro(event.priceAmountCents ?? 0)}</p>
        ) : null}
        {event.shortPitch ? <p className="text-sm leading-relaxed">{event.shortPitch}</p> : null}
      </div>
    </article>
  )
}
