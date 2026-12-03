export const MAIN_SITE = "https://www.catiasofiarituais.com"
export const CONTACT_PAGE = "https://www.catiasofiarituais.com/fale-comigo"
export const CONTACT_EMAIL = "catiasofiarituais@gmail.com"
export const WHATSAPP_DISPLAY = "+351 967 449 757"
export const WHATSAPP_URL = "https://wa.me/351967449757"
export const TIME_ZONE = "Europe/Lisbon"

export function siteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  return value.replace(/\/$/, "")
}

export function absoluteUrl(pathOrUrl: string | null | undefined) {
  if (!pathOrUrl) return undefined
  if (pathOrUrl.startsWith("https://") || pathOrUrl.startsWith("http://")) return pathOrUrl
  if (pathOrUrl.startsWith("/") && !pathOrUrl.startsWith("//")) return `${siteUrl()}${pathOrUrl}`
  return undefined
}
