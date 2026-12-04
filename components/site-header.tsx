import Link from "next/link"
import { Logo } from "@/components/logo"
import { copy } from "@/lib/copy"
import { CONTACT_PAGE } from "@/lib/site"

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <Link href="/" aria-label={copy.meta.siteName}>
          <Logo />
        </Link>
        <nav aria-label={copy.meta.siteName} className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm">
          <Link className="underline-offset-4 hover:underline" href="/eventos">
            {copy.nav.events}
          </Link>
          <Link className="underline-offset-4 hover:underline" href="/eventos#memoria">
            {copy.nav.memory}
          </Link>
          <a className="underline-offset-4 hover:underline" href={CONTACT_PAGE}>
            {copy.nav.talk}
          </a>
        </nav>
      </div>
    </header>
  )
}
