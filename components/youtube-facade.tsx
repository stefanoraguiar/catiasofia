"use client"

import { useEffect, useState } from "react"
import { copy } from "@/lib/copy"
import { youtubeWatchUrl } from "@/lib/youtube"

export function YoutubeFacade({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false)
  const [sharp, setSharp] = useState(false)
  const hq = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
  const max = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`

  useEffect(() => {
    const probe = new window.Image()
    probe.onload = () => {
      if (probe.naturalWidth >= 640) setSharp(true)
    }
    probe.src = max
  }, [max])

  return (
    <div className="mt-8">
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-ink">
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="group absolute inset-0"
            onClick={() => setPlaying(true)}
            aria-label={copy.event.watchVideo}
          >
            {/* Remote thumbnail; next/image is unnecessary for a one-off click target. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sharp ? max : hq} alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-0 bg-ink/20 transition group-hover:bg-ink/30" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-lg">
              <PlayIcon />
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 text-sm">
        <a className="underline underline-offset-4" href={youtubeWatchUrl(id)} target="_blank" rel="noopener noreferrer">
          {copy.event.watchOnYoutube}
        </a>
      </p>
    </div>
  )
}

function PlayIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M8 5.5v11l9-5.5-9-5.5z" fill="currentColor" />
    </svg>
  )
}
