import { EventForm } from "@/components/admin/event-form"
import { blankEventForm } from "@/lib/blank-form"
import { contentWriteMode } from "@/lib/content-mode"
import { copy } from "@/lib/copy"

export const dynamic = "force-dynamic"

export default function NewEventPage() {
  return (
    <main id="conteudo">
      <h1 className="mb-6 font-serif text-5xl">{copy.admin.new}</h1>
      <EventForm originalSlug={null} fileSha="" initial={blankEventForm()} writeMode={contentWriteMode()} />
    </main>
  )
}
