import { handleLoveTempleInscricao, handleLoveTempleOptions } from "@/lib/love-temple-inscricao"

export async function OPTIONS(request: Request) {
  return handleLoveTempleOptions(request)
}

export async function POST(request: Request) {
  return handleLoveTempleInscricao(request)
}
