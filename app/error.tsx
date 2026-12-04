"use client"

import { useEffect } from "react"
import { copy } from "@/lib/copy"

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error("page error")
  }, [])
  return (
    <main id="conteudo" className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-serif text-5xl">{copy.error.title}</h1>
      <p className="mt-4 leading-relaxed">{copy.error.lead}</p>
      <button className="btn mt-8" type="button" onClick={() => reset()}>
        {copy.error.retry}
      </button>
    </main>
  )
}
