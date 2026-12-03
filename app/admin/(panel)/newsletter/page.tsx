import { copy } from "@/lib/copy"
import { formatTimestamp } from "@/lib/dates"
import { db } from "@/lib/db"

export default async function NewsletterPage() {
  const people = await db().newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } })
  return (
    <main id="conteudo">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-5xl">{copy.admin.newsletterTitle}</h1>
          <p className="mt-2 text-muted">{copy.admin.newsletterCount(people.length)}</p>
        </div>
        <a className="btn btn-ghost" href="/api/admin/newsletter/csv">
          {copy.admin.export}
        </a>
      </div>
      {people.length === 0 ? (
        <p className="mt-8">{copy.admin.newsletterEmpty}</p>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-3xl border border-line bg-card">
          {people.map((person) => (
            <li key={person.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
              <span>{person.email}</span>
              <span className="text-muted">{formatTimestamp(person.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
