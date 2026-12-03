"use client"

import { useActionState } from "react"
import { subscribeNewsletter } from "@/app/actions/newsletter"
import { copy } from "@/lib/copy"
import { limits } from "@/lib/limits"

export function NewsletterForm({ id = "avisa-me" }: { id?: string }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, {})
  return (
    <form id={id} action={action} className="space-y-3" noValidate>
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor={`${id}-website`}>{copy.newsletter.honeypot}</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="block text-sm" htmlFor={`${id}-email`}>
        {copy.newsletter.email}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          maxLength={limits.email}
          autoComplete="email"
          aria-invalid={state.fieldErrors?.email ? true : undefined}
          aria-describedby={state.fieldErrors?.email ? `${id}-error` : undefined}
          className="field sm:flex-1"
        />
        <button className="btn" type="submit" disabled={pending}>
          {pending ? copy.newsletter.sending : copy.newsletter.submit}
        </button>
      </div>
      {state.fieldErrors?.email ? (
        <p id={`${id}-error`} className="text-sm text-ink" role="alert">
          {state.fieldErrors.email}
        </p>
      ) : null}
      {state.message ? (
        <p className="text-sm" role="status">
          {state.message}
        </p>
      ) : null}
    </form>
  )
}
