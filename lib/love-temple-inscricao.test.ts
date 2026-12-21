import assert from "node:assert/strict"
import test from "node:test"
import { OPTIONS, POST } from "../app/api/love-temple/inscricao/route"
import {
  escapeHtml,
  loveTempleEmailBodies,
  loveTempleEmailPayload,
  parseLoveTempleInscricao,
} from "./love-temple-inscricao"

const valid = {
  nome: "Ana Silva",
  idade: "34",
  email: "ana@example.com",
  telemovel: "912 345 678",
  experiencia: "nao",
  motiva: "Quero atravessar o fogo com presença.",
  explorar: "Gostaria de explorar o prazer como força vital.",
  limites: "",
  evento: "Love Temple · 2.ª edição",
}

function request(method: string, origin: string | null, body?: unknown) {
  const headers = new Headers()
  if (origin) headers.set("origin", origin)
  if (body !== undefined) headers.set("content-type", "application/json")
  return new Request("https://eventos.catiasofiarituais.com/api/love-temple/inscricao", {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

test("valid inscrição parses and normalises fields", () => {
  const parsed = parseLoveTempleInscricao({ ...valid, email: " Ana@Example.com ", idade: 34 })
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  assert.equal(parsed.data.email, "ana@example.com")
  assert.equal(parsed.data.idade, "34")
})

test("invalid inscrição is rejected", () => {
  const parsed = parseLoveTempleInscricao({ ...valid, idade: "17", email: "nao-e-email" })
  assert.equal(parsed.ok, false)
})

test("email bodies escape html and include every field", () => {
  const parsed = parseLoveTempleInscricao({
    ...valid,
    nome: `Ana <script>alert("x")</script>`,
    limites: "Preciso de espaço & silêncio",
  })
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  const { html, text } = loveTempleEmailBodies(parsed.data)
  assert.match(html, /Ana &lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/)
  assert.doesNotMatch(html, /<script>/)
  assert.match(html, /Preciso de espaço &amp; silêncio/)
  assert.match(text, /Evento: Love Temple · 2.ª edição/)
  assert.match(text, /Já participou: Não/)
  assert.equal(escapeHtml(`&<>"'`), "&amp;&lt;&gt;&quot;&#39;")
})

test("payload uses default from/to and applicant reply-to", () => {
  const previousFrom = process.env.LOVE_TEMPLE_FROM_EMAIL
  const previousTo = process.env.LOVE_TEMPLE_TO_EMAILS
  delete process.env.LOVE_TEMPLE_FROM_EMAIL
  delete process.env.LOVE_TEMPLE_TO_EMAILS
  const parsed = parseLoveTempleInscricao(valid)
  assert.equal(parsed.ok, true)
  if (!parsed.ok) return
  const payload = loveTempleEmailPayload(parsed.data)
  assert.equal(payload.from, "Love Temple <lovetemple@stefanoaguiar.com>")
  assert.deepEqual(payload.to, ["catiasofiarituais@gmail.com", "stefano@stefanoaguiar.com"])
  assert.equal(payload.reply_to, "ana@example.com")
  assert.equal(payload.subject, "Nova candidatura Love Temple — Ana Silva")
  if (previousFrom === undefined) delete process.env.LOVE_TEMPLE_FROM_EMAIL
  else process.env.LOVE_TEMPLE_FROM_EMAIL = previousFrom
  if (previousTo === undefined) delete process.env.LOVE_TEMPLE_TO_EMAILS
  else process.env.LOVE_TEMPLE_TO_EMAILS = previousTo
})

test("OPTIONS echoes an allowed origin and rejects others", async () => {
  const allowed = await OPTIONS(request("OPTIONS", "https://lovetemple.energy"))
  assert.equal(allowed.status, 204)
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), "https://lovetemple.energy")
  assert.equal(allowed.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS")
  assert.equal(allowed.headers.get("Access-Control-Allow-Headers"), "Content-Type, Accept")
  assert.equal(allowed.headers.get("Vary"), "Origin")

  const blocked = await OPTIONS(request("OPTIONS", "https://evil.example"))
  assert.equal(blocked.status, 403)
  assert.equal(blocked.headers.get("Access-Control-Allow-Origin"), null)
})

test("honeypot returns ok without sending email", async () => {
  const originalFetch = globalThis.fetch
  let called = false
  globalThis.fetch = (async () => {
    called = true
    return new Response("no", { status: 500 })
  }) as typeof fetch
  try {
    const response = await POST(request("POST", "https://www.lovetemple.energy", { ...valid, empresa: "  bot  " }))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true })
    assert.equal(called, false)
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://www.lovetemple.energy")
  } finally {
    globalThis.fetch = originalFetch
  }
})

test("POST sends through Resend and returns ok", async () => {
  const originalFetch = globalThis.fetch
  const originalKey = process.env.RESEND_API_KEY
  process.env.RESEND_API_KEY = "re_test_key"
  const calls: Array<{ url: string; init?: RequestInit }> = []
  globalThis.fetch = (async (url, init) => {
    calls.push({ url: String(url), init })
    return Response.json({ id: "email_123" })
  }) as typeof fetch
  try {
    const response = await POST(request("POST", "https://lovetemple.energy", valid))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { ok: true })
    assert.equal(calls.length, 1)
    assert.equal(calls[0]?.url, "https://api.resend.com/emails")
    const headers = new Headers(calls[0]?.init?.headers)
    assert.equal(headers.get("Authorization"), "Bearer re_test_key")
    const payload = JSON.parse(String(calls[0]?.init?.body)) as { reply_to: string; to: string[]; subject: string }
    assert.equal(payload.reply_to, "ana@example.com")
    assert.deepEqual(payload.to, ["catiasofiarituais@gmail.com", "stefano@stefanoaguiar.com"])
    assert.equal(payload.subject, "Nova candidatura Love Temple — Ana Silva")
  } finally {
    globalThis.fetch = originalFetch
    if (originalKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = originalKey
  }
})

test("POST returns 400 for invalid input and 500 without an API key", async () => {
  const invalid = await POST(request("POST", "http://localhost:3000", { ...valid, telemovel: "123" }))
  assert.equal(invalid.status, 400)
  const invalidBody = (await invalid.json()) as { ok: boolean; error: string }
  assert.equal(invalidBody.ok, false)
  assert.equal(typeof invalidBody.error, "string")

  const originalKey = process.env.RESEND_API_KEY
  delete process.env.RESEND_API_KEY
  try {
    const missing = await POST(request("POST", "http://127.0.0.1:3000", valid))
    assert.equal(missing.status, 500)
    assert.equal(((await missing.json()) as { ok: boolean }).ok, false)
  } finally {
    if (originalKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = originalKey
  }
})

test("POST returns 502 when Resend fails and omits CORS for unknown origins", async () => {
  const originalFetch = globalThis.fetch
  const originalKey = process.env.RESEND_API_KEY
  process.env.RESEND_API_KEY = "re_test_key"
  globalThis.fetch = (async () => new Response("nope", { status: 403 })) as typeof fetch
  try {
    const response = await POST(request("POST", "https://evil.example", valid))
    assert.equal(response.status, 502)
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), null)
    assert.equal(((await response.json()) as { ok: boolean }).ok, false)
  } finally {
    globalThis.fetch = originalFetch
    if (originalKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = originalKey
  }
})
