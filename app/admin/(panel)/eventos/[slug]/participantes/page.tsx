import Link from "next/link"
import { notFound } from "next/navigation"
import { copy } from "@/lib/copy"
import { readEvent } from "@/lib/content"
import { formatTimestamp } from "@/lib/dates"
import { formatEuro } from "@/lib/money"
import { participantsForEvent } from "@/lib/participants"

export const dynamic = "force-dynamic"

export default async function ParticipantsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const file = await readEvent(slug)
  if (!file) notFound()
  const result = await participantsForEvent(slug)
  return (
    <main id="conteudo">
      <p className="text-sm">
        <Link className="underline" href={`/admin/eventos/${file.event.slug}`}>{copy.admin.back}</Link>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">{copy.admin.registrationsTitle}</h1>
          <p className="mt-2 text-muted">{file.event.title}</p>
          <p className="mt-2 max-w-xl text-sm text-muted">{copy.admin.registrationsNote}</p>
        </div>
        {"participants" in result ? (
          <a className="btn btn-ghost" href={`/api/admin/eventos/${file.event.slug}/csv`}>{copy.admin.export}</a>
        ) : null}
      </div>
      {"missing" in result ? <p className="mt-8">{copy.admin.registrationsMissing}</p> : null}
      {"error" in result ? <p className="mt-8" role="alert">{copy.admin.registrationsError}</p> : null}
      {"participants" in result && result.participants.length === 0 ? <p className="mt-8">{copy.admin.registrationsEmpty}</p> : null}
      {"participants" in result && result.participants.length > 0 ? (
        <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">{copy.register.name}</th>
                <th className="px-4 py-3 font-medium">{copy.register.email}</th>
                <th className="px-4 py-3 font-medium">{copy.admin.columns.status}</th>
                <th className="px-4 py-3 font-medium">{copy.event.price}</th>
                <th className="px-4 py-3 font-medium">{copy.admin.columns.when}</th>
              </tr>
            </thead>
            <tbody>
              {result.participants.map((person) => (
                <tr key={person.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">{person.name || "—"}</td>
                  <td className="px-4 py-3">{person.email || "—"}</td>
                  <td className="px-4 py-3">{person.paid ? copy.registrationStatus.confirmed : person.status}</td>
                  <td className="px-4 py-3">{person.amountCents != null ? formatEuro(person.amountCents) : "—"}</td>
                  <td className="px-4 py-3">{formatTimestamp(new Date(person.createdAt))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </main>
  )
}
