function fold(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
}

/** While typing: keep a trailing hyphen so "teste-" can become "teste-interno". */
export function slugifyDraft(value: string) {
  return fold(value)
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 80)
}

export function slugify(value: string) {
  return slugifyDraft(value).replace(/-+$/g, "")
}
