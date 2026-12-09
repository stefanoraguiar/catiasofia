/**
 * Accept a Portuguese number, with or without +351, and other international
 * numbers that already include a country code. Returns a compact +E.164 form.
 */
export function normalizePhone(value: string) {
  const trimmed = value.trim()
  if (!trimmed || !/^[\d+\s()./-]+$/.test(trimmed)) return null
  let compact = trimmed.replace(/[\s()./-]/g, "")
  if (compact.startsWith("00")) compact = `+${compact.slice(2)}`
  if (/^[29]\d{8}$/.test(compact)) compact = `+351${compact}`
  if (!/^\+[1-9]\d{7,14}$/.test(compact)) return null
  return compact
}
