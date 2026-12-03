import Link from "next/link"
import { copy } from "@/lib/copy"
import { CONTACT_EMAIL, CONTACT_PAGE, MAIN_SITE, WHATSAPP_DISPLAY, WHATSAPP_URL } from "@/lib/site"

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[1.4fr_1fr] md:px-6">
        <div>
          <p className="font-serif text-3xl italic">Cátia Sofia</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">{copy.footer.note}</p>
        </div>
        <ul className="space-y-2 text-sm">
          <li>
            <a className="underline-offset-4 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </li>
          <li>
            <a className="underline-offset-4 hover:underline" href={WHATSAPP_URL}>
              {copy.footer.whatsapp} {WHATSAPP_DISPLAY}
            </a>
          </li>
          <li>
            <a className="underline-offset-4 hover:underline" href={CONTACT_PAGE}>
              {copy.footer.talk}
            </a>
          </li>
          <li>
            <a className="underline-offset-4 hover:underline" href={MAIN_SITE}>
              {copy.footer.main}
            </a>
          </li>
          <li>
            <Link className="underline-offset-4 hover:underline" href="/#encontros">
              {copy.footer.events}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  )
}
