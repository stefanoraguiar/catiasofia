import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { EventTemplate } from "@/components/event-template"
import { copy } from "@/lib/copy"
import { getPublicEvent, listPublicEvents } from "@/lib/events"
import { eventJsonLd } from "@/lib/jsonld"
import { absoluteUrl } from "@/lib/site"

export const revalidate = 3600

export function generateStaticParams() {
  return listPublicEvents().map((event) => ({ slug: event.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const event = getPublicEvent(slug)
  if (!event) return { title: copy.meta.eventFallback }
  const title = event.seoTitle || event.title
  const description = event.seoDescription || event.shortPitch || copy.meta.description
  const image = absoluteUrl(event.ogImageUrl)
  return {
    title,
    description,
    alternates: { canonical: `/eventos/${event.slug}` },
    openGraph: { title, description, type: "website", images: image ? [image] : undefined },
  }
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const event = getPublicEvent(slug)
  if (!event) notFound()
  const data = eventJsonLd(event)
  return (
    <main id="conteudo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />
      <EventTemplate event={event} freeSignupAction={process.env.FREE_SIGNUP_FORM_ACTION || null} />
    </main>
  )
}
