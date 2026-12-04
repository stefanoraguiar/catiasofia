import Image from "next/image"
import Link from "next/link"
import { RegistrationPanel } from "@/components/registration-panel"
import { copy } from "@/lib/copy"
import { formatEventWhen } from "@/lib/dates"
import { formatEuro } from "@/lib/money"
import { CONTACT_PAGE } from "@/lib/site"
import type { PublicEvent } from "@/lib/types"

export function EventTemplate({
  event,
  preview = false,
  freeSignupAction = null,
}: {
  event: PublicEvent
  preview?: boolean
  freeSignupAction?: string | null
}) {
  const when = formatEventWhen(new Date(event.startAt), event.endAt ? new Date(event.endAt) : null, event.allDay)
  const place = [event.venueName, event.venueCity].filter(Boolean).join(", ")
  const showMemory = event.isPast
  const showForm = !event.isPast && event.status !== "cancelled"
  const priceLine = event.priceLabel || (event.priceAmountCents != null ? formatEuro(event.priceAmountCents) : "")

  return (
    <article>
      {preview ? (
        <p className="bg-blush px-4 py-3 text-center text-sm text-ink">{copy.event.previewBanner}</p>
      ) : null}
      {event.isExample ? (
        <p className="bg-ink px-4 py-3 text-center text-sm text-white">{copy.event.example}</p>
      ) : null}
      {event.status === "cancelled" || event.status === "postponed" ? (
        <p className="bg-blush/40 px-4 py-3 text-center text-sm">
          {event.status === "cancelled" ? copy.event.cancelled : copy.event.postponed}
          {event.statusNote ? ` — ${event.statusNote}` : ""}
        </p>
      ) : null}

      <div className="bg-ink">
        {event.heroImageUrl ? (
          <div className="relative mx-auto aspect-[4/3] max-h-[70vh] w-full md:aspect-[16/8]">
            <Image
              src={event.heroImageUrl}
              alt={event.heroImageAlt || ""}
              fill
              priority
              sizes="100vw"
              className="object-cover"
              unoptimized
            />
          </div>
        ) : (
          <div className="h-48 bg-[radial-gradient(circle_at_70%_40%,#f48a8a,transparent_36%),#112f4a]" />
        )}
      </div>

      <div className="mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-14">
        <p className="font-button text-xs uppercase tracking-[0.22em] text-muted">{copy.types[event.type]}</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-medium md:text-6xl">{event.title}</h1>
        {event.subtitle ? <p className="mt-4 font-serif text-2xl italic text-ink/90">{event.subtitle}</p> : null}
        <dl className="mt-6 space-y-2 text-sm text-muted">
          <div>
            <dt className="inline font-medium text-ink">{copy.event.when}: </dt>
            <dd className="inline">{when}</dd>
          </div>
          {place ? (
            <div>
              <dt className="inline font-medium text-ink">{copy.event.where}: </dt>
              <dd className="inline">{place}</dd>
            </div>
          ) : null}
          <div>
            <dt className="inline font-medium text-ink">{copy.event.format}: </dt>
            <dd className="inline">{copy.formats[event.format]}</dd>
          </div>
        </dl>

        {event.shortPitch ? <p className="mt-8 text-lg leading-relaxed">{event.shortPitch}</p> : null}

        <SpotPhoto url={event.photo2Url} alt={event.photo2Alt} caption={event.photo2Caption} />

        <div className="mt-8">
          <RegistrationPanel
            slug={event.slug}
            mode={event.registrationMode}
            status={event.status}
            ctaLabel={event.ctaLabel}
            capacity={event.capacity}
            priceLabel={event.priceLabel}
            priceAmountCents={event.priceAmountCents}
            donationMinCents={event.donationMinCents}
            donationMaxCents={event.donationMaxCents}
            externalUrl={event.externalUrl}
            isPast={event.isPast}
            freeSignupAction={freeSignupAction}
            preview={preview}
          />
        </div>

        {event.about ? (
          <Block title={copy.event.about}>
            <div className="prose-event whitespace-pre-line leading-relaxed">{event.about}</div>
          </Block>
        ) : null}

        <SpotPhoto url={event.photo3Url} alt={event.photo3Alt} caption={event.photo3Caption} />

        {event.programme.length > 0 ? (
          <Block title={copy.event.programme}>
            <ol className="space-y-5">
              {event.programme.map((item) => (
                <li key={`${item.time}-${item.title}`}>
                  {item.time ? (
                    <p className="font-button text-xs uppercase tracking-[0.16em] text-muted">{item.time}</p>
                  ) : null}
                  <p className="font-serif text-2xl">{item.title}</p>
                  {item.description ? <p className="mt-1 text-sm leading-relaxed">{item.description}</p> : null}
                </li>
              ))}
            </ol>
          </Block>
        ) : null}

        {event.whatToBring ? (
          <Block title={copy.event.bring}>
            <p className="whitespace-pre-line leading-relaxed">{event.whatToBring}</p>
          </Block>
        ) : null}

        {event.facilitators.length > 0 ? (
          <Block title={copy.event.facilitators}>
            <ul className="space-y-6">
              {event.facilitators.map((person) => (
                <li key={person.name} className="flex gap-4">
                  {person.photoUrl ? (
                    <Image
                      src={person.photoUrl}
                      alt=""
                      width={80}
                      height={80}
                      className="h-20 w-20 shrink-0 rounded-full object-cover"
                      unoptimized
                    />
                  ) : null}
                  <div>
                    <p className="font-serif text-2xl">{person.name}</p>
                    {person.bio ? <p className="mt-1 text-sm leading-relaxed">{person.bio}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </Block>
        ) : null}

        {priceLine || event.priceDetails || event.registrationMode === "donation" ? (
          <Block title={copy.event.price}>
            {priceLine ? <p className="font-serif text-3xl">{priceLine}</p> : null}
            {event.registrationMode === "donation" && event.donationMinCents != null && event.donationMaxCents != null ? (
              <p className="text-sm">{copy.event.donationRange(event.donationMinCents, event.donationMaxCents)}</p>
            ) : null}
            {event.priceDetails ? <p className="whitespace-pre-line leading-relaxed">{event.priceDetails}</p> : null}
          </Block>
        ) : null}

        <Block title={copy.event.practical}>
          <dl className="space-y-3 text-sm leading-relaxed">
            <div>
              <dt className="font-medium">{copy.event.format}</dt>
              <dd className="text-muted">{copy.formats[event.format]}</dd>
            </div>
            {event.venueAddress || place ? (
              <div>
                <dt className="font-medium">{copy.event.where}</dt>
                <dd className="text-muted">{[event.venueName, event.venueAddress, event.venueCity].filter(Boolean).join(", ")}</dd>
              </div>
            ) : null}
            {event.capacity != null ? (
              <div>
                <dt className="font-medium">{copy.admin.fields.capacity.label}</dt>
                <dd className="text-muted">
                  {event.spotsLeft === 0 ? copy.event.full : event.spotsLeft != null ? copy.event.spots(event.spotsLeft) : event.capacity}
                </dd>
              </div>
            ) : null}
            {event.format !== "presencial" ? <p>{copy.event.onlineHidden}</p> : null}
          </dl>
        </Block>

        {showMemory && event.gallery.length > 0 ? (
          <Block title={copy.event.gallery}>
            <ul className="grid gap-4 sm:grid-cols-2">
              {event.gallery.map((image) => (
                <li key={image.url}>
                  <Image
                    src={image.url}
                    alt={image.alt}
                    width={800}
                    height={600}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                    unoptimized
                  />
                </li>
              ))}
            </ul>
          </Block>
        ) : null}

        {showMemory && event.testimonials.length > 0 ? (
          <Block title={copy.event.testimonials}>
            <ul className="space-y-6">
              {event.testimonials.map((item) => (
                <li key={item.author + item.quote.slice(0, 16)} className="border-l-2 border-blush pl-4">
                  <blockquote className="font-serif text-2xl leading-snug">“{item.quote}”</blockquote>
                  <p className="mt-2 text-sm text-muted">
                    {item.author}
                    {item.detail ? ` · ${item.detail}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </Block>
        ) : null}

        <div className="mt-12 border-t border-line pt-8">
          <p className="font-serif text-2xl italic">{copy.event.closing}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {showForm ? (
              <a className="btn" href="#inscricao">
                {event.ctaLabel}
              </a>
            ) : null}
            <a className="btn btn-ghost" href={CONTACT_PAGE}>
              {copy.nav.talk}
            </a>
            <Link className="btn btn-ghost" href="/eventos">
              {copy.nav.events}
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

function SpotPhoto({ url, alt, caption }: { url: string; alt: string; caption: string }) {
  if (!url) return null
  return (
    <figure className="mt-8">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-ink">
        <Image src={url} alt={alt} fill sizes="(min-width: 768px) 720px, 100vw" className="object-cover" unoptimized />
      </div>
      {caption ? <figcaption className="mt-3 text-sm text-muted">{caption}</figcaption> : null}
    </figure>
  )
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 border-t border-line pt-8">
      <h2 className="font-serif text-3xl font-medium md:text-4xl">{title}</h2>
      <div className="mt-5 space-y-3">{children}</div>
    </section>
  )
}
