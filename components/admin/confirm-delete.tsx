"use client"

import { deleteEventAction } from "@/app/actions/admin"
import { copy } from "@/lib/copy"

export function ConfirmDelete({ slug, sha }: { slug: string; sha: string }) {
  return (
    <form
      action={deleteEventAction.bind(null, slug, sha)}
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
