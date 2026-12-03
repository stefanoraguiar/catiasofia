"use server"

import { AuthError } from "next-auth"
import { signIn } from "@/lib/auth"
import { copy } from "@/lib/copy"

export async function login(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.AUTH_SECRET) {
    return { error: copy.admin.login.notConfigured }
  }
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/admin",
    })
  } catch (error) {
    if (error instanceof AuthError) return { error: copy.admin.login.invalid }
    throw error
  }
  return {}
}
