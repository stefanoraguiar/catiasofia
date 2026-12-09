"use client"

import { useState } from "react"
import { EventTemplate } from "@/components/event-template"
import { copy } from "@/lib/copy"
import type { PublicEvent } from "@/lib/types"

export function EventPreviewFrame({ event }: { event: PublicEvent }) {
  const [device, setDevice] = useState<"desktop" | "phone">("desktop")
  return (
    <div className="flex max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[2rem] border border-line bg-paper shadow-[0_24px_60px_-40px_rgba(17,47,74,0.8)]">
      <PreviewBar device={device} onDevice={setDevice} />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className={device === "phone" ? "mx-auto max-w-[390px] border-x border-line" : ""}>
          <EventTemplate event={event} preview />
        </div>
      </div>
    </div>
  )
}

export function EventPreviewDrawer({ event, onClose }: { event: PublicEvent; onClose: () => void }) {
  const [device, setDevice] = useState<"desktop" | "phone">("phone")
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper xl:hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <PreviewBar device={device} onDevice={setDevice} />
        <button type="button" className="text-sm underline" onClick={onClose}>{copy.admin.previewClose}</button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className={device === "phone" ? "mx-auto max-w-[390px]" : ""}>
          <EventTemplate event={event} preview />
        </div>
      </div>
    </div>
  )
}

function PreviewBar({
  device,
  onDevice,
}: {
  device: "desktop" | "phone"
  onDevice: (device: "desktop" | "phone") => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
      <p className="text-xs uppercase tracking-[0.16em] text-muted">{copy.admin.previewBadge}</p>
      <div className="flex gap-2 text-xs">
        <button type="button" className={device === "phone" ? "underline" : "text-muted"} onClick={() => onDevice("phone")}>{copy.admin.previewPhone}</button>
        <button type="button" className={device === "desktop" ? "underline" : "text-muted"} onClick={() => onDevice("desktop")}>{copy.admin.previewDesktop}</button>
      </div>
    </div>
  )
}
