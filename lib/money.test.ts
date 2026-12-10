import assert from "node:assert/strict"
import test from "node:test"
import { formatPriceLabel } from "./money"

test("plain price text gains a euro sign in pt-PT", () => {
  assert.equal(formatPriceLabel("95"), "95 €")
  assert.equal(formatPriceLabel("95,00"), "95 €")
  assert.equal(formatPriceLabel("95.5"), "95,5 €")
  assert.equal(formatPriceLabel("45-60"), "45–60 €")
  assert.equal(formatPriceLabel("45 a 60"), "45–60 €")
  assert.equal(formatPriceLabel("45,50-60"), "45,5–60 €")
  assert.equal(formatPriceLabel("95 €"), "95 €")
  assert.equal(formatPriceLabel("EUR 95"), "EUR 95")
  assert.equal(formatPriceLabel("oferta consciente"), "oferta consciente")
  assert.equal(formatPriceLabel("  "), "")
})
