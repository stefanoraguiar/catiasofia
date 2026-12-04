import { copy } from "@/lib/copy"
import { CONTACT_PAGE } from "@/lib/site"
import { limits } from "@/lib/limits"

/**
 * Extension point for a future newsletter service.
 * Pass `action` (from NEWSLETTER_FORM_ACTION) to post the email elsewhere.
 * With no action, the block shows the contact call to action. Nothing is stored here.
 */
export function NewsletterBlock({ action, id = "avisa-me" }: { action?: string | null; id?: string }) {
  if (!action) {
    return (
      <div id={id}>
        <h2 className="font-serif text-4xl">{copy.newsletter.fallbackTitle}</h2>
        <p className="mt-3 text-muted">{copy.newsletter.fallbackLead}</p>
        <a className="btn mt-6" href={CONTACT_PAGE}>
          {copy.nav.talk}
        </a>
      </div>
    )
  }
  return (
    <form id={id} action={action} method="post" className="space-y-3">
      <h2 className="font-serif text-4xl">{copy.newsletter.title}</h2>
      <p className="text-muted">{copy.newsletter.lead}</p>
      <label className="block text-sm" htmlFor={`${id}-email`}>
        {copy.newsletter.email}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input id={`${id}-email`} name="email" type="email" required maxLength={limits.email} autoComplete="email" className="field sm:flex-1" />
        <button className="btn" type="submit">
          {copy.newsletter.submit}
        </button>
      </div>
    </form>
  )
}
