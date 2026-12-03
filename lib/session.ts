import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import {
  LOCK_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  isSessionTokenValid,
  lockToken,
  nextLock,
  readLock,
  type LockState,
} from "@/lib/session-token"

function secret() {
  return process.env.AUTH_SECRET ?? ""
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  }
}

export async function isAdmin() {
  const jar = await cookies()
  return isSessionTokenValid(jar.get(SESSION_COOKIE)?.value, secret())
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login")
}

export async function startAdminSession() {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, createSessionToken(secret()), cookieOptions(SESSION_MAX_AGE))
  jar.delete(LOCK_COOKIE)
}

export async function clearAdminSession() {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, "", { ...cookieOptions(0), maxAge: 0 })
}

export async function currentLock(): Promise<LockState> {
  const jar = await cookies()
  return readLock(jar.get(LOCK_COOKIE)?.value, secret())
}

export async function recordFailedLogin() {
  const jar = await cookies()
  const state = nextLock(readLock(jar.get(LOCK_COOKIE)?.value, secret()))
  jar.set(LOCK_COOKIE, lockToken(state, secret()), cookieOptions(60 * 60))
  return state
}
