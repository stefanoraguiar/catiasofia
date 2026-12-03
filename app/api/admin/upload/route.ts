import { put } from "@vercel/blob"
import { auth } from "@/lib/auth"
import { copy } from "@/lib/copy"

const types = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user) {
    return Response.json({ error: copy.admin.login.invalid }, { status: 401 })
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ error: copy.admin.uploadMissing }, { status: 503 })
  }
  const form = await request.formData()
  const file = form.get("file")
  if (!(file instanceof File) || file.size > 4 * 1024 * 1024 || !types.has(file.type)) {
    return Response.json({ error: copy.admin.uploadFailed }, { status: 400 })
  }
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60)
  const blob = await put(`eventos/${crypto.randomUUID()}-${safeName}`, file, {
    access: "public",
    token: process.env.BLOB_READ_WRITE_TOKEN,
  })
  return Response.json({ url: blob.url })
}
