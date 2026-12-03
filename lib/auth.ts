import "server-only"
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { copy } from "@/lib/copy"

function secretsMatch(input: string, expected: string) {
  const left = Buffer.from(input)
  const right = Buffer.from(expected)
  if (left.length !== right.length) {
    timingSafeEqual(left, left)
    return false
  }
  return timingSafeEqual(left, right)
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: copy.admin.login.email, type: "email" },
        password: { label: copy.admin.login.password, type: "password" },
      },
      authorize: async (credentials) => {
        const email = String(credentials?.email ?? "").trim().toLowerCase()
        const password = String(credentials?.password ?? "")
        const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? ""
        const adminPassword = process.env.ADMIN_PASSWORD ?? ""
        if (!adminEmail || !adminPassword || !email || !password) return null
        if (email !== adminEmail || !secretsMatch(password, adminPassword)) return null
        return { id: "admin", email: process.env.ADMIN_EMAIL, name: "Cátia Sofia" }
      },
    }),
  ],
  callbacks: {
    authorized({ auth: session, request }) {
      const { pathname } = request.nextUrl
      if (pathname.startsWith("/api/admin")) {
        if (session) return true
        return NextResponse.json({ error: copy.admin.login.invalid }, { status: 401 })
      }
      if (pathname.startsWith("/admin/login")) {
        if (session) return NextResponse.redirect(new URL("/admin", request.nextUrl))
        return true
      }
      if (pathname.startsWith("/admin")) return !!session
      return true
    },
  },
})
