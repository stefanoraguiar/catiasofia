"use server"

import { z } from "zod"
import { copy } from "@/lib/copy"
import { db } from "@/lib/db"
import { limits } from "@/lib/limits"
import type { ActionState } from "@/lib/types"

export async function subscribeNewsletter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { message: copy.newsletter.success }
  }
  const parsed = z.string().trim().email(copy.validation.email).max(limits.email).safeParse(formData.get("email"))
  if (!parsed.success) {
    return { fieldErrors: { email: parsed.error.issues[0]?.message ?? copy.validation.email } }
  }
  const email = parsed.data.toLowerCase()
  const existing = await db().newsletterSubscriber.findUnique({ where: { email } })
  if (existing) return { message: copy.newsletter.already }
  await db().newsletterSubscriber.create({ data: { email } })
  return { message: copy.newsletter.success }
}
