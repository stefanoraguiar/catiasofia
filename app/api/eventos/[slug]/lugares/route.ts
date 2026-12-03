import { readPublishedEvent } from "@/lib/content"
import { paidPlaces } from "@/lib/participants"

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params
  const event = await readPublishedEvent(slug)
  if (!event || event.capacity == null || (event.registrationMode !== "paid" && event.registrationMode !== "donation")) {
    return Response.json({ spotsLeft: null })
  }
  const taken = await paidPlaces(slug)
  if (taken == null) return Response.json({ spotsLeft: null })
  return Response.json({ spotsLeft: Math.max(0, event.capacity - taken) }, { headers: { "Cache-Control": "no-store" } })
}
