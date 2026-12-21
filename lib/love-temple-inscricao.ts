import { createHash } from "node:crypto"
import { z } from "zod"

export const LOVE_TEMPLE_ORIGINS = [
  "https://lovetemple.energy",
  "https://www.lovetemple.energy",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
] as const

const DEFAULT_FROM = "Love Temple <lovetemple@stefanoaguiar.com>"
const DEFAULT_TO = ["catiasofiarituais@gmail.com", "stefano@stefanoaguiar.com"]
const RESEND_URL = "https://api.resend.com/emails"

const allowedOrigins = new Set<string>(LOVE_TEMPLE_ORIGINS)

export type LoveTempleInscricao = {
  nome: string
  idade: string
  email: string
  telemovel: string
  experiencia: string
  motiva: string
  explorar: string
  limites: string
  evento: string
}

const idadeSchema = z.union([z.string(), z.number()]).transform((value, ctx) => {
  const idade = typeof value === "number" ? value : Number(String(value).trim())
  if (!Number.isInteger(idade) || idade < 18 || idade > 120) {
    ctx.addIssue({ code: "custom", message: "A idade tem de ser um número entre 18 e 120." })
    return z.NEVER
  }
  return String(idade)
})

const telemovelSchema = z
  .string()
  .trim()
  .max(24, "O telemóvel é demasiado longo.")
  .refine((value) => {
    const digits = value.replace(/\D/g, "")
    return digits.length >= 9 && digits.length <= 15
  }, "Indica um telemóvel válido.")

export const loveTempleInscricaoSchema = z.object({
  nome: z.string().trim().min(2, "O nome precisa de pelo menos 2 caracteres.").max(120, "O nome é demasiado longo."),
  idade: idadeSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(160, "O email é demasiado longo.")
    .pipe(z.email("Esse email não parece válido.")),
  telemovel: telemovelSchema,
  experiencia: z.string().trim().min(1, "Indica a tua experiência."),
  motiva: z.string().trim().min(3, "A motivação precisa de pelo menos 3 caracteres.").max(1200, "Encurta este texto."),
  explorar: z.string().trim().min(3, "A resposta precisa de pelo menos 3 caracteres.").max(1200, "Encurta este texto."),
  limites: z.string().trim().max(1200, "Encurta este texto.").optional().default(""),
  empresa: z.string().optional(),
  evento: z.string().trim().max(200, "O nome do evento é demasiado longo.").optional().default(""),
})

export function corsHeaders(origin: string | null): Headers {
  const headers = new Headers({ Vary: "Origin" })
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin)
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS")
    headers.set("Access-Control-Allow-Headers", "Content-Type, Accept")
  }
  return headers
}

export function isAllowedOrigin(origin: string | null) {
  return Boolean(origin && allowedOrigins.has(origin))
}

export function jsonWithCors(origin: string | null, body: unknown, status: number) {
  const headers = corsHeaders(origin)
  headers.set("Content-Type", "application/json")
  return new Response(JSON.stringify(body), { status, headers })
}

export function honeypotTriggered(body: unknown) {
  if (!body || typeof body !== "object") return false
  const empresa = (body as { empresa?: unknown }).empresa
  return typeof empresa === "string" && empresa.trim() !== ""
}

export function parseLoveTempleInscricao(body: unknown):
  | { ok: true; data: LoveTempleInscricao }
  | { ok: false; error: string } {
  const parsed = loveTempleInscricaoSchema.safeParse(body)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Os dados da candidatura não são válidos." }
  }
  const { nome, idade, email, telemovel, experiencia, motiva, explorar, limites, evento } = parsed.data
  return {
    ok: true,
    data: { nome, idade, email, telemovel, experiencia, motiva, explorar, limites, evento },
  }
}

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function experienciaLabel(value: string) {
  const normalised = value.trim().toLowerCase()
  if (normalised === "sim") return "Sim"
  if (normalised === "nao" || normalised === "não") return "Não"
  return value
}

function fieldRows(data: LoveTempleInscricao) {
  const rows: Array<[string, string]> = [
    ["Nome", data.nome],
    ["Idade", data.idade],
    ["Email", data.email],
    ["Telemóvel", data.telemovel],
    ["Já participou", experienciaLabel(data.experiencia)],
    ["O que a traz", data.motiva],
    ["O que gostaria de explorar", data.explorar],
    ["Limites ou necessidades", data.limites || "Não indicado"],
  ]
  if (data.evento) rows.unshift(["Evento", data.evento])
  return rows
}

export function loveTempleEmailBodies(data: LoveTempleInscricao) {
  const rows = fieldRows(data)
  const text = [
    "Nova candidatura Love Temple",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
  ].join("\n")

  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="padding:8px 12px 8px 0;vertical-align:top;color:#5c4a3a;">${escapeHtml(label)}</th><td style="padding:8px 0;white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`,
    )
    .join("")

  const html = `<!DOCTYPE html>
<html lang="pt-PT">
  <body style="margin:0;padding:24px;font-family:Georgia,serif;color:#2b2118;background:#f7f1e8;">
    <h1 style="font-size:22px;font-weight:normal;margin:0 0 16px;">Nova candidatura Love Temple</h1>
    <table style="border-collapse:collapse;width:100%;max-width:640px;">${htmlRows}</table>
  </body>
</html>`

  return { text, html }
}

export function loveTempleFromEmail() {
  return process.env.LOVE_TEMPLE_FROM_EMAIL?.trim() || DEFAULT_FROM
}

export function loveTempleToEmails() {
  const raw = process.env.LOVE_TEMPLE_TO_EMAILS?.trim()
  if (!raw) return [...DEFAULT_TO]
  const emails = raw.split(",").map((item) => item.trim()).filter(Boolean)
  return emails.length > 0 ? emails : [...DEFAULT_TO]
}

export function loveTempleEmailPayload(data: LoveTempleInscricao) {
  const { text, html } = loveTempleEmailBodies(data)
  return {
    from: loveTempleFromEmail(),
    to: loveTempleToEmails(),
    reply_to: data.email,
    subject: `Nova candidatura Love Temple — ${data.nome}`,
    html,
    text,
  }
}

function idempotencyKey(payload: ReturnType<typeof loveTempleEmailPayload>) {
  const digest = createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 32)
  return `love-temple-inscricao/${digest}`
}

export async function sendLoveTempleEmail(data: LoveTempleInscricao) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    console.error("Love Temple inscrição: RESEND_API_KEY em falta.")
    return { ok: false as const, status: 500, error: "O envio de email não está configurado." }
  }

  const payload = loveTempleEmailPayload(data)
  let response: Response
  try {
    response = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey(payload),
      },
      body: JSON.stringify(payload),
    })
  } catch (error) {
    console.error("Love Temple inscrição: falha de rede ao contactar o Resend.", error instanceof Error ? error.message : "erro")
    return { ok: false as const, status: 502, error: "Não foi possível enviar a candidatura." }
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "")
    console.error("Love Temple inscrição: o Resend recusou o email.", { status: response.status, body })
    return { ok: false as const, status: 502, error: "Não foi possível enviar a candidatura." }
  }

  return { ok: true as const }
}

export async function handleLoveTempleInscricao(request: Request) {
  const origin = request.headers.get("origin")
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return jsonWithCors(origin, { ok: false, error: "O pedido tem de ser JSON válido." }, 400)
  }

  if (honeypotTriggered(body)) {
    return jsonWithCors(origin, { ok: true }, 200)
  }

  const parsed = parseLoveTempleInscricao(body)
  if (!parsed.ok) {
    return jsonWithCors(origin, { ok: false, error: parsed.error }, 400)
  }

  const sent = await sendLoveTempleEmail(parsed.data)
  if (!sent.ok) {
    return jsonWithCors(origin, { ok: false, error: sent.error }, sent.status)
  }
  return jsonWithCors(origin, { ok: true }, 200)
}

export function handleLoveTempleOptions(request: Request) {
  const origin = request.headers.get("origin")
  if (origin && !isAllowedOrigin(origin)) {
    return new Response(null, { status: 403, headers: corsHeaders(origin) })
  }
  return new Response(null, { status: 204, headers: corsHeaders(origin) })
}
