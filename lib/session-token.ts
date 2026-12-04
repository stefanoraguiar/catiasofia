import { createHmac, timingSafeEqual } from "node:crypto"

export const SESSION_COOKIE = "admin_session"
export const LOCK_COOKIE = "admin_lock"
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14
const MAX_ATTEMPTS = 8
const LOCK_MS = 15 * 60 * 1000

function sign(payload: string, secret: string) {
  const mac = createHmac("sha256", secret).update(payload).digest("base64url")
  return `${payload}.${mac}`
}

function verify(token: string, secret: string) {
  const index = token.lastIndexOf(".")
  if (index <= 0) return null
  const payload = token.slice(0, index)
  const mac = token.slice(index + 1)
  const expected = createHmac("sha256", secret).update(payload).digest("base64url")
  const left = Buffer.from(mac)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null
  return payload
}

function encode(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString("base64url")
}

function decode<T>(payload: string): T | null {
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T
  } catch {
    return null
  }
}

export function createSessionToken(secret: string) {
  return sign(encode({ exp: Date.now() + SESSION_MAX_AGE * 1000 }), secret)
}

export function isSessionTokenValid(token: string | undefined, secret: string | undefined) {
  if (!token || !secret) return false
  const payload = verify(token, secret)
  if (!payload) return false
  const data = decode<{ exp?: number }>(payload)
  return typeof data?.exp === "number" && data.exp > Date.now()
}

export type LockState = { attempts: number; until: number }

export function readLock(token: string | undefined, secret: string | undefined): LockState {
  if (!token || !secret) return { attempts: 0, until: 0 }
  const payload = verify(token, secret)
  if (!payload) return { attempts: 0, until: 0 }
  const data = decode<{ attempts?: number; until?: number }>(payload)
  return {
    attempts: typeof data?.attempts === "number" ? data.attempts : 0,
    until: typeof data?.until === "number" ? data.until : 0,
  }
}

export function nextLock(current: LockState, now = Date.now()) {
  const attempts = current.until > now ? current.attempts : current.attempts + 1
  const until = attempts >= MAX_ATTEMPTS ? now + LOCK_MS : 0
  return { attempts, until }
}

export function lockToken(state: LockState, secret: string) {
  return sign(encode(state), secret)
}

export function passwordsMatch(input: string, expected: string) {
  const left = createHmac("sha256", "admin-password").update(input).digest()
  const right = createHmac("sha256", "admin-password").update(expected).digest()
  return timingSafeEqual(left, right)
}
