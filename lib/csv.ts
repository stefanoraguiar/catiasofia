function cell(value: string) {
  if (/[",\r\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}

export function toCsv(rows: string[][]) {
  return `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`
}
