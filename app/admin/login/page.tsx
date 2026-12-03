"use client"

import { useActionState } from "react"
import Link from "next/link"
import { login } from "@/app/actions/login"
import { Logo } from "@/components/logo"
import { copy } from "@/lib/copy"

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, {})
  return (
    <main id="conteudo" className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 py-16">
      <Logo />
      <h1 className="mt-8 font-serif text-5xl">{copy.admin.login.title}</h1>
      <p className="mt-3 text-muted">{copy.admin.login.lead}</p>
      <form action={action} className="mt-8 space-y-4">
        <label className="block text-sm" htmlFor="email">
          {copy.admin.login.email}
          <input id="email" name="email" type="email" autoComplete="username" required className="field mt-2" />
        </label>
        <label className="block text-sm" htmlFor="password">
          {copy.admin.login.password}
          <input id="password" name="password" type="password" autoComplete="current-password" required className="field mt-2" />
        </label>
        {state.error ? <p role="alert">{state.error}</p> : null}
        <button className="btn w-full" type="submit" disabled={pending}>
          {pending ? copy.admin.login.sending : copy.admin.login.submit}
        </button>
      </form>
      <Link className="mt-6 text-sm underline" href="/">
        {copy.admin.viewSite}
      </Link>
    </main>
  )
}
