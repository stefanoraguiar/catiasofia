import Link from "next/link"
import { notFound } from "next/navigation"
import { copy, type RegistrationStatus } from "@/lib/copy"
import { formatTimestamp } from "@/lib/dates"
import { db } from "@/lib/db"
import { formatEuro } from "@/lib/money"

export default async function RegistrationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const event = await db().event.findUnique({
    where: { id },
    include: { registrations: { orderBy: { createdAt: "desc" } } },
  })
  if (!event) notFound()
  return (
    <main id="conteudo">
      <p className="text-sm">
        <Link className="underline" href={`/admin/eventos/${event.id}`}>
          {copy.admin.back}
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">{copy.admin.registrationsTitle}</h1>
          <p className="mt-2 text-muted">{event.title}</p>
        </div>
        <a className="btn btn-ghost" href={`/api/admin/eventos/${event.id}/csv`}>
          {copy.admin.export}
        </a>
      </div>
      {event.registrations.length === 0 ? (
        <p className="mt-8">{copy.admin.registrationsEmpty}</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-card">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">{copy.register.name}</th>
                <th className="px-4 py-3 font-medium">{copy.register.email}</th>
                <th className="px-4 py-3 font-medium">{copy.register.phone}</th>
                <th className="px-4 py-3 font-medium">{copy.admin.columns.status}</th>
                <th className="px-4 py-3 font-medium">{copy.event.price}</th>
                <th className="px-4 py-3 font-medium">{copy.admin.columns.when}</th>
              </tr>
            </thead>
            <tbody>
              {event.registrations.map((registration) => (
                <tr key={registration.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    {registration.name}
                    {registration.note ? <span className="mt-1 block text-muted">{registration.note}</span> : null}
                  </td>
                  <td className="px-4 py-3">{registration.email}</td>
                  <td className="px-4 py-3">{registration.phone}</td>
                  <td className="px-4 py-3">
                    {copy.registrationStatus[registration.status as RegistrationStatus] ?? registration.status}
                  </td>
                  <td className="px-4 py-3">
                    {registration.amountCents != null ? formatEuro(registration.amountCents) : "—"}
                  </td>
                  <td className="px-4 py-3">{formatTimestamp(registration.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
