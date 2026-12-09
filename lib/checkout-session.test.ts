import assert from "node:assert/strict"
import test from "node:test"
import { createCheckoutSession, type CheckoutSessionInput } from "./checkout-session"
import { checkStoredPrice, judgeStripePrice } from "./stripe-price"

const base: CheckoutSessionInput = {
  registrationMode: "paid",
  stripePriceId: "",
  title: "Retiro",
  subtitle: "Um dia lento",
  amountCents: 4500,
  slug: "retiro",
  email: "ana@example.com",
  name: "Ana",
  phone: "+351912345678",
  successUrl: "https://eventos.example/checkout/sucesso?session_id={CHECKOUT_SESSION_ID}",
  cancelUrl: "https://eventos.example/checkout/cancelado?evento=retiro",
  idempotencyKey: "checkout_retiro_ana_1",
}

function mockClient() {
  const calls: unknown[] = []
  const client = {
    checkout: {
      sessions: {
        create: async (params: unknown, options?: unknown) => {
          calls.push({ params, options })
          return { url: "https://checkout.stripe.test/c/sess" }
        },
      },
    },
  }
  return { client, calls }
}

test("checkout uses an inline price when no Stripe price id is set", async () => {
  const { client, calls } = mockClient()
  const session = await createCheckoutSession(client, base)
  assert.equal(session.url, "https://checkout.stripe.test/c/sess")
  const sent = calls[0] as { params: { line_items: unknown[]; metadata: { phone: string }; phone_number_collection: { enabled: boolean } } }
  assert.deepEqual(sent.params.line_items, [{
    quantity: 1,
    price_data: {
      currency: "eur",
      unit_amount: 4500,
      product_data: { name: "Retiro", description: "Um dia lento" },
    },
  }])
  assert.equal(sent.params.metadata.phone, "+351912345678")
  assert.equal(sent.params.phone_number_collection.enabled, true)
})

test("checkout charges the dashboard price when a paid event has a price id", async () => {
  const { client, calls } = mockClient()
  await createCheckoutSession(client, { ...base, stripePriceId: "price_abc123" })
  const sent = calls[0] as { params: { line_items: unknown[]; metadata: { eventSlug: string; phone: string } } }
  assert.deepEqual(sent.params.line_items, [{ quantity: 1, price: "price_abc123" }])
  assert.equal(sent.params.metadata.eventSlug, "retiro")
  assert.equal(sent.params.metadata.phone, "+351912345678")
})

test("a donation ignores a leftover price id and keeps the chosen amount", async () => {
  const { client, calls } = mockClient()
  await createCheckoutSession(client, { ...base, registrationMode: "donation", stripePriceId: "price_abc123", amountCents: 2000 })
  const sent = calls[0] as { params: { line_items: Array<{ price_data?: { unit_amount: number } }> } }
  assert.equal(sent.params.line_items[0]?.price_data?.unit_amount, 2000)
})

test("stripe price checks reject missing, inactive and recurring prices, and warn on a mismatch", async () => {
  assert.equal(judgeStripePrice(null, 4500).ok, false)
  assert.equal(judgeStripePrice({ active: false, type: "one_time", currency: "eur", unit_amount: 4500 }, 4500).ok, false)
  assert.equal(judgeStripePrice({ active: true, type: "recurring", currency: "eur", unit_amount: 4500 }, 4500).ok, false)
  assert.deepEqual(
    judgeStripePrice({ active: true, type: "one_time", currency: "eur", unit_amount: 5000 }, 4500),
    { ok: true, warning: true },
  )
  assert.deepEqual(
    judgeStripePrice({ active: true, type: "one_time", currency: "eur", unit_amount: 4500 }, 4500),
    { ok: true, warning: false },
  )

  const missing = await checkStoredPrice({ prices: { retrieve: async () => { throw new Error("no") } } }, "price_missing", 4500)
  assert.equal(missing.ok, false)
  const mismatch = await checkStoredPrice({
    prices: { retrieve: async () => ({ active: true, type: "one_time", currency: "eur", unit_amount: 1000 }) },
  }, "price_ok", 4500)
  assert.deepEqual(mismatch, { ok: true, warning: true })
})
