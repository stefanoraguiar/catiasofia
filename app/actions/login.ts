"use server"

import { redirect } from "next/navigation"
import { copy } from "@/lib/copy"
import { currentLock, recordFailedLogin, startAdminSession } from "@/lib/session"
import { passwordsMatch } from "@/lib/session-token"

async function pause() {
  await new Promise((resolve) => setTimeout(resolve, 1000))
}

export async function login(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const configured = process.env.ADMIN_PASSWORD && process.env.AUTH_SECRET
  if (!configured) return { error: copy.admin.login.notConfigured }
  const lock = await currentLock()
  if (lock.until > Date.now()) {
    await pause()
    return { error: copy.admin.login.locked }
  }
  const password = String(formData.get("password") ?? "")
  if (!passwordsMatch(password, process.env.ADMIN_PASSWORD ?? "")) {
    await pause()
    const next = await recordFailedLogin()
    return { error: next.until > Date.now() ? copy.admin.login.locked : copy.admin.login.invalid }
  }
  await startAdminSession()
  redirect("/admin")
}
