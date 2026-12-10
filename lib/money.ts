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

const amount = String.raw`\d+(?:[.,]\d{1,2})?`
const singleAmount = new RegExp(`^${amount}$`)
const amountRange = new RegExp(`^(${amount})\\s*(?:-|–|—|a)\\s*(${amount})$`, "i")

/** Turn a bare number or range into pt-PT euros. Leave phrases and existing currency marks alone. */
export function formatPriceLabel(value: string) {
  const trimmed = value.trim()
  if (!trimmed || /€|\beur\b/i.test(trimmed)) return trimmed
  const range = amountRange.exec(trimmed)
  if (range) {
    const start = formatPlainAmount(range[1])
    const end = formatPlainAmount(range[2])
    if (start && end) return `${start}–${end} €`
    return trimmed
  }
  if (!singleAmount.test(trimmed)) return trimmed
  const amountText = formatPlainAmount(trimmed)
  return amountText ? `${amountText} €` : trimmed
}

function formatPlainAmount(raw: string) {
  const normalized = raw.replace(",", ".")
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null
  return new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(normalized))
}

export function isAllowedAmount(cents: number) {
  return cents >= limits.amountMinCents && cents <= limits.amountMaxCents
}
