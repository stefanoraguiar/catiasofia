import { copy } from "@/lib/copy"
import { isAdmin } from "@/lib/session"

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: copy.admin.login.invalid }, { status: 401 })
  const form = await request.formData()
  const slug = String(form.get("slug") ?? "").trim()
  if (!SLUG.test(slug)) {
    return Response.json({ error: copy.admin.uploadNeedsSlug }, { status: 400 })
  }
  return Response.json({ error: copy.admin.uploadWithSave }, { status: 400 })
}
