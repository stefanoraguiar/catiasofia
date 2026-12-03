import { TIME_ZONE } from "@/lib/site"

const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

export function isDateTimeInput(value: string) {
  return DATE_TIME.test(value)
}

function partsAt(instant: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant))
  const map: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value
  }
  if (map.hour === "24") map.hour = "00"
  return map
}

/** Interpret a `datetime-local` value as Europe/Lisbon wall time. */
export function lisbonInputToUtc(value: string): Date {
  const match = DATE_TIME.exec(value)
  if (!match) throw new Error("Data inválida")
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const desired = Date.UTC(year, month - 1, day, hour, minute, 0)
  let utc = desired
  for (let step = 0; step < 3; step += 1) {
    const zoned = partsAt(utc)
    const asUtc = Date.UTC(
      Number(zoned.year),
      Number(zoned.month) - 1,
      Number(zoned.day),
      Number(zoned.hour),
      Number(zoned.minute),
      Number(zoned.second),
    )
    const next = desired - (asUtc - utc)
    if (next === utc) return new Date(utc)
    utc = next
  }
  return new Date(utc)
}

export function toLisbonInputValue(date: Date) {
  const map = partsAt(date.getTime())
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`
}

export function lisbonDayKey(date: Date) {
  return toLisbonInputValue(date).slice(0, 10)
}

export function sameLisbonDay(a: Date, b: Date) {
  return lisbonDayKey(a) === lisbonDayKey(b)
}

export function eventEndsAt(event: { startAt: Date; endAt: Date | null; allDay: boolean }) {
  if (event.endAt) return event.endAt
  if (event.allDay) {
    return lisbonInputToUtc(`${lisbonDayKey(event.startAt)}T23:59`)
  }
  return event.startAt
}

export function isPastEvent(
  event: { startAt: Date; endAt: Date | null; allDay: boolean },
  now = new Date(),
) {
  return eventEndsAt(event).getTime() < now.getTime()
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatEventWhen(
  start: Date,
  end: Date | null,
  allDay: boolean,
) {
  const dateFmt = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
  const timeFmt = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  })
  const startLabel = capitalize(dateFmt.format(start))
  if (!end || sameLisbonDay(start, end)) {
    if (allDay) return startLabel
    if (end) return `${startLabel}, ${timeFmt.format(start)}–${timeFmt.format(end)}`
    return `${startLabel}, ${timeFmt.format(start)}`
  }
  const endLabel = capitalize(dateFmt.format(end))
  if (allDay) return `${startLabel} — ${endLabel}`
  return `${startLabel}, ${timeFmt.format(start)} — ${endLabel}, ${timeFmt.format(end)}`
}

export function formatShortWhen(date: Date, allDay: boolean) {
  const dateFmt = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  })
  const timeFmt = new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  })
  const label = dateFmt.format(date)
  if (allDay) return label
  return `${label}, ${timeFmt.format(date)}`
}

export function formatTimestamp(date: Date) {
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: TIME_ZONE,
    dateStyle: "short",
    timeStyle: "short",
  }).format(date)
}
