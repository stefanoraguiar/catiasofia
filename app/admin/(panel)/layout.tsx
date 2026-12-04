import Link from "next/link"
import { redirect } from "next/navigation"
import { Logo } from "@/components/logo"
import { contentWriteMode } from "@/lib/content-mode"
import { copy } from "@/lib/copy"
import { clearAdminSession, requireAdmin } from "@/lib/session"

export const dynamic = "force-dynamic"

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  const mode = contentWriteMode()
  return (
    <>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link href="/admin" aria-label={copy.admin.brand}>
            <Logo compact />
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <Link className="underline-offset-4 hover:underline" href="/admin">{copy.admin.events}</Link>
            <Link className="underline-offset-4 hover:underline" href="/admin/newsletter">{copy.admin.newsletter}</Link>
            <Link className="underline-offset-4 hover:underline" href="/">{copy.admin.viewSite}</Link>
            <form action={async () => { "use server"; await clearAdminSession(); redirect("/admin/login") }}>
              <button className="underline-offset-4 hover:underline" type="submit">{copy.admin.logout}</button>
            </form>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8">
        {mode === "github" ? <p className="mb-6 rounded-2xl bg-white px-4 py-3 text-sm">{copy.admin.liveNote}</p> : null}
        {children}
      </div>
    </>
  )
}
