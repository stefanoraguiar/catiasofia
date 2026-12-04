import { NewsletterBlock } from "@/components/newsletter-block"
import { copy } from "@/lib/copy"

export const dynamic = "force-dynamic"

export default function NewsletterAdminPage() {
  const action = process.env.NEWSLETTER_FORM_ACTION || null
  return (
    <main id="conteudo">
      <h1 className="font-serif text-5xl">{copy.admin.newsletterTitle}</h1>
      <p className="mt-4 max-w-xl leading-relaxed">{copy.admin.newsletterAdminLead}</p>
      <div className="mt-8 max-w-xl rounded-3xl border border-line bg-card p-6">
        <NewsletterBlock action={action} id="avisa-me-admin" />
      </div>
    </main>
  )
}
