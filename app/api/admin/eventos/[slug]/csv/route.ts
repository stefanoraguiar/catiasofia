import { toCsv } from "@/lib/csv"
import { formatTimestamp } from "@/lib/dates"
import { formatEuro } from "@/lib/money"
import { participantsForEvent } from "@/lib/participants"
import { isAdmin } from "@/lib/session"

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 })
  const { slug } = await context.params
  const result = await participantsForEvent(slug)
  if (!("participants" in result)) return new Response("Stripe is not configured", { status: 503 })
  const rows = [
    ["nome", "email", "telefone", "estado", "pago", "valor_eur", "data", "sessao"],
    ...result.participants.map((person) => [
      person.name,
      person.email,
      person.phone,
      person.status,
      person.paid ? "sim" : "nao",
      person.amountCents != null ? formatEuro(person.amountCents) : "",
      formatTimestamp(new Date(person.createdAt)),
      person.id,
    ]),
  ]
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-participantes.csv"`,
    },
  })
}
