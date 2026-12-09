"use client"

import { useEffect, useState } from "react"
import { copy } from "@/lib/copy"

const VISIBLE_MS = 10_000

/**
 * After a successful save the edit page opens with ?guardado=….
 * The token is dropped from the address bar without a new navigation,
 * so a refresh does not play the notice again and the spinner is not reset.
 */
export function SaveStatus({
  savedKey,
  writeMode,
}: {
  savedKey: string
  writeMode: "local" | "github"
}) {
  const [tracked, setTracked] = useState(savedKey)
  const [phase, setPhase] = useState<"updating" | "saved" | null>(savedKey ? "updating" : null)

  if (tracked !== savedKey) {
    setTracked(savedKey)
    setPhase(savedKey ? "updating" : null)
  }

  useEffect(() => {
    if (!savedKey) return
    const url = new URL(window.location.href)
    if (url.searchParams.has("guardado") || url.searchParams.has("aviso")) {
      url.searchParams.delete("guardado")
      url.searchParams.delete("aviso")
      const query = url.searchParams.toString()
      window.history.replaceState(window.history.state, "", `${url.pathname}${query ? `?${query}` : ""}${url.hash}`)
    }
    const timer = window.setTimeout(() => setPhase("saved"), VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [savedKey])

  if (!phase) return null

  const message = phase === "updating"
    ? (writeMode === "github" ? copy.admin.liveNote : copy.admin.savedLocal)
    : copy.admin.saved

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm"
    >
      {phase === "updating" ? (
        <span
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-ink motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : null}
      <p key={phase} className="motion-safe:animate-[fade-in_500ms_ease]">{message}</p>
    </div>
  )
}
