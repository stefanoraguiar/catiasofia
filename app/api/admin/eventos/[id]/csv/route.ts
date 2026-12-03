import { auth } from "@/lib/auth"
import { copy, type RegistrationStatus } from "@/lib/copy"
import { toCsv } from "@/lib/csv"
import { formatTimestamp } from "@/lib/dates"
import { db } from "@/lib/db"
import { formatEuro } from "@/lib/money"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return new Response("Unauthorized", { status: 401 })
  const { id } = await context.params
  const event = await db().event.findUnique({
    where: { id },
    include: { registrations: { orderBy: { createdAt: "asc" } } },
  })
  if (!event) return new Response("Not found", { status: 404 })
  const rows = [
    ["nome", "email", "telefone", "nota", "estado", "valor_eur", "data"],
    ...event.registrations.map((registration) => [
      registration.name,
      registration.email,
      registration.phone,
      registration.note,
      copy.registrationStatus[registration.status as RegistrationStatus] ?? registration.status,
      registration.amountCents != null ? formatEuro(registration.amountCents) : "",
      formatTimestamp(registration.createdAt),
    ]),
  ]
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-inscricoes.csv"`,
    },
  })
}
