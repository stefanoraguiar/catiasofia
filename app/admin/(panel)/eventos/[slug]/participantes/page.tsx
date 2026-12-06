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
      <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-card">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">{copy.admin.participantColumns.name}</th>
              <th className="px-4 py-3 font-medium">{copy.admin.participantColumns.email}</th>
              <th className="px-4 py-3 font-medium">{copy.admin.participantColumns.phone}</th>
              <th className="px-4 py-3 font-medium">{copy.admin.participantColumns.status}</th>
              <th className="px-4 py-3 font-medium">{copy.admin.participantColumns.amount}</th>
              <th className="px-4 py-3 font-medium">{copy.admin.participantColumns.date}</th>
            </tr>
          </thead>
          <tbody>
            {"missing" in result ? (
              <tr><td className="px-4 py-4" colSpan={6}>{copy.admin.registrationsMissing}</td></tr>
            ) : null}
            {"error" in result ? (
              <tr><td className="px-4 py-4" colSpan={6} role="alert">{copy.admin.registrationsError}</td></tr>
            ) : null}
            {"participants" in result && result.participants.length === 0 ? (
              <tr><td className="px-4 py-4" colSpan={6}>{copy.admin.registrationsEmpty}</td></tr>
            ) : null}
            {"participants" in result
              ? result.participants.map((person) => (
                <tr key={person.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">{person.name || "—"}</td>
                  <td className="px-4 py-3">{person.email || "—"}</td>
                  <td className="px-4 py-3">{person.phone || "—"}</td>
                  <td className="px-4 py-3">{person.paid ? copy.registrationStatus.confirmed : person.status}</td>
                  <td className="px-4 py-3">{person.amountCents != null ? formatEuro(person.amountCents) : "—"}</td>
                  <td className="px-4 py-3">{formatTimestamp(new Date(person.createdAt))}</td>
                </tr>
              ))
              : null}
          </tbody>
        </table>
      </div>
    </main>
  )
}
