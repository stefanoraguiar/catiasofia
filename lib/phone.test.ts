import assert from "node:assert/strict"
import test from "node:test"
import { mapSession, type StripeSessionShape } from "./participant-map"
import { normalizePhone } from "./phone"

test("phone numbers accept +351, national portuguese, and international formats", () => {
  assert.equal(normalizePhone("+351 912 345 678"), "+351912345678")
  assert.equal(normalizePhone("912 345 678"), "+351912345678")
  assert.equal(normalizePhone("00351 212 345 678"), "+351212345678")
  assert.equal(normalizePhone("+44 20 7946 0958"), "+442079460958")
  assert.equal(normalizePhone("123"), null)
  assert.equal(normalizePhone("liga-me"), null)
  assert.equal(normalizePhone(""), null)
})

function session(patch: Partial<StripeSessionShape>): StripeSessionShape {
  return {
    id: "cs_test",
    payment_status: "paid",
    status: "complete",
    amount_total: 4500,
    currency: "eur",
    created: 1_700_000_000,
    customer_email: "ana@example.com",
    customer_details: null,
    metadata: { eventSlug: "retiro", phone: "+351912345678" },
    ...patch,
  }
}

test("participant phone prefers Stripe's customer phone, then metadata", () => {
  assert.equal(mapSession(session({ customer_details: { phone: "+351 911 111 111" } })).phone, "+351 911 111 111")
  assert.equal(mapSession(session({ customer_details: { phone: "  " } })).phone, "+351912345678")
  assert.equal(mapSession(session({ customer_details: null, metadata: { eventSlug: "retiro" } })).phone, "")
})
