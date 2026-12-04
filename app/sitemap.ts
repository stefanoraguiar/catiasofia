import type { MetadataRoute } from "next"
import { listPublicEvents } from "@/lib/events"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl(), changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl()}/eventos`, changeFrequency: "weekly", priority: 0.9 },
    ...listPublicEvents().map((event) => ({
      url: `${siteUrl()}/eventos/${event.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]
}
