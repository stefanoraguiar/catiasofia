const MAX_EDGE = 1600
const MAX_BYTES = 1_500_000

/** Shrink a photo in the browser so the event save stays within one request. */
export async function prepareImageFile(file: File) {
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("type")
  }
  if (file.type === "image/gif") {
    if (file.size > MAX_BYTES) throw new Error("size")
    return file
  }
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) throw new Error("canvas")
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82))
  if (!blob || blob.size > MAX_BYTES) throw new Error("size")
  const name = file.name.replace(/\.[^.]+$/, "") || "imagem"
  return new File([blob], `${name}.jpg`, { type: "image/jpeg" })
}
