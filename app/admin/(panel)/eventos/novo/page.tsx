import { EventForm } from "@/components/admin/event-form"
import { blankEventForm } from "@/lib/blank-form"
import { copy } from "@/lib/copy"

export default function NewEventPage() {
  return (
    <main id="conteudo">
      <h1 className="mb-6 font-serif text-5xl">{copy.admin.new}</h1>
      <EventForm eventId={null} initial={blankEventForm()} />
    </main>
  )
}
