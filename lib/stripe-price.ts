import { copy } from "@/lib/copy"

export type StripePriceSnapshot = {
  active: boolean
  type: string
  currency: string
  unit_amount: number | null
}

export type PriceCheck = { ok: true; warning: boolean } | { ok: false; error: string }

/** A missing price is represented by null (the retrieve failed). */
export function judgeStripePrice(price: StripePriceSnapshot | null, expectedCents: number | null): PriceCheck {
  if (!price) return { ok: false, error: copy.validation.stripePriceMissing }
  if (!price.active) return { ok: false, error: copy.validation.stripePriceInactive }
  if (price.type !== "one_time") return { ok: false, error: copy.validation.stripePriceRecurring }
  const mismatch = price.currency.toLowerCase() !== "eur" || price.unit_amount !== expectedCents
  return { ok: true, warning: mismatch }
}

export async function checkStoredPrice(
  client: { prices: { retrieve: (id: string) => Promise<StripePriceSnapshot> } },
  id: string,
  expectedCents: number | null,
): Promise<PriceCheck> {
  try {
    const price = await client.prices.retrieve(id)
    return judgeStripePrice(price, expectedCents)
  } catch {
    return judgeStripePrice(null, expectedCents)
  }
}
