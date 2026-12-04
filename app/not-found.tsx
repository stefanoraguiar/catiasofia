import Link from "next/link"
import { copy } from "@/lib/copy"

export default function NotFound() {
  return (
    <main id="conteudo" className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-serif text-5xl">{copy.notFound.title}</h1>
      <p className="mt-4 leading-relaxed">{copy.notFound.lead}</p>
      <Link className="btn mt-8" href="/">
        {copy.notFound.home}
      </Link>
    </main>
  )
}
