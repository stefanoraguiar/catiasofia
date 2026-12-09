const ID = /^[A-Za-z0-9_-]{11}$/

/** Empty string when blank. Null when the link is not a usable YouTube video. */
export function youtubeIdFromUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ""
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "")
  if (host === "youtu.be") return take(url.pathname.split("/").filter(Boolean)[0])
  if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null
  if (url.pathname === "/watch" || url.pathname === "/watch/") return take(url.searchParams.get("v"))
  const [kind, id] = url.pathname.split("/").filter(Boolean)
  if (kind === "shorts" || kind === "embed" || kind === "live") return take(id)
  return null
}

export function youtubeWatchUrl(id: string) {
  return id ? `https://www.youtube.com/watch?v=${id}` : ""
}

function take(id: string | null | undefined) {
  if (!id) return null
  const bare = id.split("?")[0]?.split("&")[0] ?? ""
  return ID.test(bare) ? bare : null
}
