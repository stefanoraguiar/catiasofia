import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { EventTemplate } from "@/components/event-template"
import { copy } from "@/lib/copy"
import { getPublicEventBySlug } from "@/lib/events"
import { eventJsonLd } from "@/lib/jsonld"
import { absoluteUrl } from "@/lib/site"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  try {
    const found = await getPublicEventBySlug(slug)
    if (!found) return { title: copy.meta.eventFallback }
    const event = found.publicEvent
    const title = event.seoTitle || event.title
    const description = event.seoDescription || event.shortPitch || copy.meta.description
    const image = absoluteUrl(event.ogImageUrl)
    return {
      title,
      description,
      alternates: { canonical: `/eventos/${event.slug}` },
      openGraph: {
        title,
        description,
        type: "website",
        images: image ? [image] : undefined,
      },
    }
  } catch {
    return { title: copy.meta.eventFallback }
  }
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params
  const found = await getPublicEventBySlug(slug)
  if (!found) notFound()
  const data = eventJsonLd(found.publicEvent)
  return (
    <main id="conteudo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll("<", "\\u003c") }} />
      <EventTemplate event={found.publicEvent} />
    </main>
  )
}
