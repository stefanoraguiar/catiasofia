import { copy } from "@/lib/copy"
import { CONTACT_PAGE } from "@/lib/site"
import { limits } from "@/lib/limits"

/**
 * Extension point for on-site free registration.
 * Nothing is stored in this project. Set FREE_SIGNUP_FORM_ACTION to post
 * name, email, phone and event slug to a future service, or use registration mode "external".
 */
export function FreeSignupSlot({ slug, action, preview = false }: { slug: string; action?: string | null; preview?: boolean }) {
  if (!action) {
    return (
      <div id="inscricao" className="rounded-3xl border border-line bg-card p-6 md:p-8">
        <h2 className="font-serif text-3xl">{copy.register.title}</h2>
        <p className="mt-3 leading-relaxed">{copy.register.freeFallback}</p>
        {preview ? (
          <button type="button" className="btn mt-6" disabled>{copy.nav.talk}</button>
        ) : (
          <a className="btn mt-6" href={CONTACT_PAGE}>{copy.nav.talk}</a>
        )}
      </div>
    )
  }
  return (
    <form id="inscricao" action={preview ? undefined : action} method="post" className="space-y-4 rounded-3xl border border-line bg-card p-6 md:p-8" onSubmit={preview ? (event) => event.preventDefault() : undefined}>
      <h2 className="font-serif text-3xl">{copy.register.title}</h2>
      <input type="hidden" name="event" value={slug} />
      <label className="block text-sm" htmlFor="nome">
        {copy.register.name}
        <input id="nome" name="name" required maxLength={limits.personName} autoComplete="name" className="field mt-2" />
      </label>
      <label className="block text-sm" htmlFor="email">
        {copy.register.email}
        <input id="email" name="email" type="email" required maxLength={limits.email} autoComplete="email" className="field mt-2" />
      </label>
      <label className="block text-sm" htmlFor="telemovel">
        {copy.register.phone}
        <span id="telemovel-help" className="mt-1 block text-muted">{copy.register.phoneHelp}</span>
        <input id="telemovel" name="phone" type="tel" required maxLength={limits.phone} autoComplete="tel" inputMode="tel" aria-describedby="telemovel-help" className="field mt-2" />
      </label>
      <button className="btn" type="submit" disabled={preview}>
        {copy.register.submit}
      </button>
    </form>
  )
}
