import { ImageResponse } from "next/og"
import { copy } from "@/lib/copy"
import { getPublicEventBySlug } from "@/lib/events"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Cátia Sofia Rituais"

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  let title: string = copy.meta.siteName
  let kicker: string = copy.home.kicker
  try {
    const found = await getPublicEventBySlug(slug)
    if (found) {
      title = found.publicEvent.title
      kicker = copy.types[found.publicEvent.type]
    }
  } catch {
    title = copy.meta.siteName
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#112F4A",
          color: "#F7F2EC",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: "#F48A8A" }}>
          {kicker}
        </div>
        <div style={{ display: "flex", fontSize: 68, lineHeight: 1.05, maxWidth: 980 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 28 }}>{copy.meta.siteName}</div>
      </div>
    ),
    { ...size },
  )
}
