import Link from "next/link"
import { notFound } from "next/navigation"
import { duplicateEvent } from "@/app/actions/admin"
import { ConfirmDelete } from "@/components/admin/confirm-delete"
import { EventForm } from "@/components/admin/event-form"
import { copy } from "@/lib/copy"
import { contentWriteMode } from "@/lib/content-mode"
import { readEvent } from "@/lib/content"
import { formValuesFromEvent } from "@/lib/event-schema"

export const dynamic = "force-dynamic"

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ guardado?: string; erro?: string; aviso?: string }>
}) {
  const { slug } = await params
  const query = await searchParams
  const file = await readEvent(slug)
  if (!file) notFound()
  return (
    <main id="conteudo" className="xl:relative xl:left-1/2 xl:w-screen xl:max-w-[92rem] xl:-translate-x-1/2 xl:px-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{copy.admin.edit}</p>
          <h1 className="font-serif text-4xl md:text-5xl">{file.event.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="text-sm underline" href={`/admin/eventos/${file.event.slug}/prever`}>{copy.admin.preview}</Link>
          {file.event.status !== "draft" ? (
            <Link className="text-sm underline" href={`/eventos/${file.event.slug}`}>{copy.admin.viewPage}</Link>
          ) : null}
          <Link className="text-sm underline" href={`/admin/eventos/${file.event.slug}/participantes`}>{copy.admin.registrations}</Link>
          <form action={duplicateEvent.bind(null, file.event.slug)}>
            <button className="text-sm underline" type="submit">{copy.admin.duplicate}</button>
          </form>
          <ConfirmDelete slug={file.event.slug} sha={file.sha} />
        </div>
      </div>
      {query.erro ? <p className="mb-4 text-sm" role="alert">{copy.validation.conflict}</p> : null}
      <EventForm
        originalSlug={file.event.slug}
        fileSha={file.sha}
        initial={formValuesFromEvent(file.event)}
        savedKey={query.guardado ?? ""}
        writeMode={contentWriteMode()}
        priceWarning={query.aviso === "preco"}
      />
    </main>
  )
}
