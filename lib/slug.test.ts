import assert from "node:assert/strict"
import test from "node:test"
import { slugify, slugifyDraft } from "./slug"

test("draft slugs keep a trailing hyphen while typing", () => {
  assert.equal(slugifyDraft("teste-"), "teste-")
  assert.equal(slugifyDraft("Teste Interno"), "teste-interno")
  assert.equal(slugifyDraft("teste-interno"), "teste-interno")
  assert.equal(slugify("teste-"), "teste")
  assert.equal(slugify("teste-interno"), "teste-interno")
  assert.equal(slugify("teste--interno-"), "teste-interno")
})
