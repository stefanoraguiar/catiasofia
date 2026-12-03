import { auth } from "@/lib/auth"
import { toCsv } from "@/lib/csv"
import { formatTimestamp } from "@/lib/dates"
import { db } from "@/lib/db"

export async function GET() {
  const session = await auth()
  if (!session?.user) return new Response("Unauthorized", { status: 401 })
  const people = await db().newsletterSubscriber.findMany({ orderBy: { createdAt: "asc" } })
  const rows = [["email", "data"], ...people.map((person) => [person.email, formatTimestamp(person.createdAt)])]
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="avisa-me.csv"',
    },
  })
}
