import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { isSessionTokenValid, SESSION_COOKIE } from "@/lib/session-token"

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const loggedIn = isSessionTokenValid(request.cookies.get(SESSION_COOKIE)?.value, process.env.AUTH_SECRET)
  if (pathname.startsWith("/api/admin")) {
    if (loggedIn) return NextResponse.next()
    return NextResponse.json({ error: "Não autenticada." }, { status: 401 })
  }
  if (pathname.startsWith("/admin/login")) {
    if (loggedIn) return NextResponse.redirect(new URL("/admin", request.url))
    return NextResponse.next()
  }
  if (pathname.startsWith("/admin") && !loggedIn) {
    return NextResponse.redirect(new URL("/admin/login", request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
}
