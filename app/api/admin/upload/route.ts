import { isAdmin } from "@/lib/session"
import { writeImage } from "@/lib/content"
import { copy } from "@/lib/copy"

const types = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: copy.admin.login.invalid }, { status: 401 })
  const form = await request.formData()
  const file = form.get("file")
  const slug = String(form.get("slug") ?? "evento")
  if (!(file instanceof File) || file.size > 4 * 1024 * 1024 || !types.has(file.type)) {
    return Response.json({ error: copy.admin.uploadFailed }, { status: 400 })
  }
  const saved = await writeImage(slug, file.name, Buffer.from(await file.arrayBuffer()))
  if ("error" in saved) return Response.json(saved, { status: 500 })
  return Response.json(saved)
}
