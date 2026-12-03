import { limits } from "@/lib/limits"

export function eurosToCents(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, "").replace("€", "")
  if (!trimmed) return null
  const normalized = trimmed.replace(",", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  const cents = Math.round(Number(normalized) * 100)
  if (!Number.isSafeInteger(cents)) return null
  return cents
}

export function centsToInput(cents: number | null | undefined) {
  if (cents == null) return ""
  return (cents / 100).toFixed(2).replace(".", ",")
}

export function formatEuro(cents: number) {
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100)
}

export function isAllowedAmount(cents: number) {
  return cents >= limits.amountMinCents && cents <= limits.amountMaxCents
}
