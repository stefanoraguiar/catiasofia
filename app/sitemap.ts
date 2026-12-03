import type { MetadataRoute } from "next"
import { listPublicEvents } from "@/lib/events"
import { siteUrl } from "@/lib/site"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap[number] = {
    url: siteUrl(),
    changeFrequency: "weekly",
    priority: 1,
  }
  try {
    const events = await listPublicEvents()
    return [
      home,
      ...events.map((event) => ({
        url: `${siteUrl()}/eventos/${event.slug}`,
        lastModified: event.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ]
  } catch {
    return [home]
  }
}
