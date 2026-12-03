"use client"

import { deleteEvent } from "@/app/actions/admin"
import { copy } from "@/lib/copy"

export function ConfirmDelete({ id }: { id: string }) {
  return (
    <form
      action={deleteEvent.bind(null, id)}
      onSubmit={(event) => {
        if (!window.confirm(copy.admin.deleteConfirm)) event.preventDefault()
      }}
    >
      <button className="text-sm underline" type="submit">
        {copy.admin.delete}
      </button>
    </form>
  )
}
