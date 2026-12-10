"use client"

import { useActionState, useEffect, useState } from "react"
import { startCheckout } from "@/app/actions/checkout"
import { FreeSignupSlot } from "@/components/free-signup-slot"
import { copy, type EventStatus, type RegistrationMode } from "@/lib/copy"
import { limits } from "@/lib/limits"
import { centsToInput, formatEuro, formatPriceLabel } from "@/lib/money"
import { CONTACT_PAGE } from "@/lib/site"

type Props = {
  slug: string
  mode: RegistrationMode
  status: EventStatus
  ctaLabel: string
  capacity: number | null
  priceLabel: string
  priceAmountCents: number | null
  donationMinCents: number | null
  donationMaxCents: number | null
  externalUrl: string
  isPast: boolean
  freeSignupAction?: string | null
  preview?: boolean
}

export function RegistrationPanel(props: Props) {
  const [spotsLeft, setSpotsLeft] = useState<number | null>(null)
  const [state, action, pending] = useActionState(startCheckout, {})

  useEffect(() => {
    if (props.capacity == null || (props.mode !== "paid" && props.mode !== "donation")) return
    let ignore = false
    fetch(`/api/eventos/${props.slug}/lugares`)
      .then((response) => response.json())
      .then((data: { spotsLeft?: number | null }) => {
        if (!ignore && typeof data.spotsLeft === "number") setSpotsLeft(data.spotsLeft)
      })
      .catch(() => undefined)
    return () => {
      ignore = true
    }
  }, [props.capacity, props.mode, props.slug])

  if (props.status === "cancelled") {
    return (
      <Panel>
        <h2 className="font-serif text-3xl">{copy.event.cancelled}</h2>
        <a className="btn mt-6" href={CONTACT_PAGE}>{copy.nav.talk}</a>
      </Panel>
    )
  }

  if (props.isPast) {
    return (
      <Panel>
        <h2 className="font-serif text-3xl">{copy.event.past}</h2>
        <p className="mt-3 leading-relaxed">{copy.event.pastLead}</p>
        <a className="btn mt-6" href={CONTACT_PAGE}>{copy.nav.talk}</a>
      </Panel>
    )
  }

  if (props.mode === "external") {
    return (
      <Panel>
        <p className="text-sm text-muted">{copy.event.externalNote}</p>
        <Spots left={spotsLeft} />
        {props.preview ? (
          <button type="button" className="btn mt-6" disabled>{props.ctaLabel}</button>
        ) : (
          <a className="btn mt-6" href={props.externalUrl}>{props.ctaLabel}</a>
        )}
      </Panel>
    )
  }

  if (props.mode === "free") {
    return <FreeSignupSlot slug={props.slug} action={props.freeSignupAction} preview={props.preview} />
  }

  if (spotsLeft === 0) {
    return (
      <Panel>
        <h2 className="font-serif text-3xl">{copy.register.title}</h2>
        <p className="mt-3">{copy.register.full}</p>
      </Panel>
    )
  }

  const minLabel = props.donationMinCents != null ? formatEuro(props.donationMinCents) : ""
  const maxLabel = props.donationMaxCents != null ? formatEuro(props.donationMaxCents) : ""

  return (
    <Panel>
      <h2 className="font-serif text-3xl">{copy.register.title}</h2>
      <Spots left={spotsLeft} />
      {props.mode === "paid" && props.priceAmountCents != null ? (
        <p className="mt-3 text-sm">{copy.register.fixedPrice}: {formatPriceLabel(props.priceLabel) || formatEuro(props.priceAmountCents)}</p>
      ) : null}
      {props.mode === "donation" ? <p className="mt-3 text-sm">{copy.register.amountHelp(minLabel, maxLabel)}</p> : null}
      {props.preview ? <p className="mt-3 text-sm text-muted">{copy.event.previewBanner}</p> : null}
      <form action={props.preview ? undefined : action} className="mt-5 space-y-4" noValidate onSubmit={props.preview ? (event) => event.preventDefault() : undefined}>
        <input type="hidden" name="slug" value={props.slug} />
        <Honeypot />
        <Field id="nome" name="name" label={copy.register.name} maxLength={limits.personName} autoComplete="name" error={state.fieldErrors?.name} required />
        <Field id="email" name="email" type="email" label={copy.register.email} maxLength={limits.email} autoComplete="email" error={state.fieldErrors?.email} required />
        <Field id="telemovel" name="phone" type="tel" label={copy.register.phone} help={copy.register.phoneHelp} maxLength={limits.phone} autoComplete="tel" inputMode="tel" error={state.fieldErrors?.phone} required />
        {props.mode === "donation" ? (
          <Field id="donativo" name="amount" label={copy.register.amount} inputMode="decimal" defaultValue={props.donationMinCents != null ? centsToInput(props.donationMinCents) : ""} error={state.fieldErrors?.amount} required />
        ) : null}
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input className="mt-1 h-4 w-4" type="checkbox" name="consent" value="true" required />
          <span>{copy.register.consent}</span>
        </label>
        {state.fieldErrors?.consent ? <p className="text-sm" role="alert">{state.fieldErrors.consent}</p> : null}
        {state.error ? <p className="text-sm" role="alert">{state.error}</p> : null}
        <button className="btn" type="submit" disabled={pending || props.preview}>
          {pending ? copy.register.sending : props.ctaLabel}
        </button>
      </form>
    </Panel>
  )
}

function Panel({ children }: { children: React.ReactNode }) {
  return <div id="inscricao" className="rounded-3xl border border-line bg-card p-6 shadow-[0_20px_50px_-36px_rgba(17,47,74,0.7)] md:p-8">{children}</div>
}

function Spots({ left }: { left: number | null }) {
  if (left == null) return null
  return <p className="mt-3 font-button text-xs uppercase tracking-[0.16em] text-muted">{left === 0 ? copy.event.full : copy.event.spots(left)}</p>
}

function Honeypot() {
  return (
    <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
      <label htmlFor="website">{copy.register.honeypot}</label>
      <input id="website" name="website" tabIndex={-1} autoComplete="off" />
    </div>
  )
}

function Field({
  id,
  name,
  label,
  help,
  error,
  type = "text",
  ...props
}: { id: string; name: string; label: string; help?: string; error?: string; type?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const described = help ? `${id}-help` : undefined
  return (
    <label className="block text-sm" htmlFor={id}>
      {label}
      {help ? <span id={described} className="mt-1 block text-muted">{help}</span> : null}
      <input id={id} name={name} type={type} aria-invalid={error ? true : undefined} aria-describedby={described} className="field mt-2" {...props} />
      {error ? <span className="mt-1 block" role="alert">{error}</span> : null}
    </label>
  )
}
