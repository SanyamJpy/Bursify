import { Temporal } from "@js-temporal/polyfill";

export const BERLIN_TIME_ZONE = "Europe/Berlin";

const pad = (value) => String(value).padStart(2, "0");

export function berlinDateKey(value = Temporal.Now.instant()) {
  const instant = value instanceof Temporal.Instant
    ? value
    : value instanceof Date
      ? Temporal.Instant.fromEpochMilliseconds(value.getTime())
      : typeof value === "number"
        ? Temporal.Instant.fromEpochMilliseconds(value)
        : Temporal.Instant.from(value);
  return instant
    .toZonedDateTimeISO(BERLIN_TIME_ZONE)
    .toPlainDate()
    .toString();
}

export function berlinClockTime(instantValue) {
  const time = Temporal.Instant.from(instantValue)
    .toZonedDateTimeISO(BERLIN_TIME_ZONE)
    .toPlainTime();
  return `${pad(time.hour)}:${pad(time.minute)}`;
}

export function berlinStartOfDay(dateKey) {
  return Temporal.PlainDate.from(dateKey)
    .toZonedDateTime({
      timeZone: BERLIN_TIME_ZONE,
      plainTime: "00:00",
    })
    .toInstant();
}

export function berlinWallTimeToInstant(dateKey, time) {
  return Temporal.PlainDateTime.from(`${dateKey}T${time}`)
    .toZonedDateTime(BERLIN_TIME_ZONE, { disambiguation: "reject" })
    .toInstant();
}

export function addBerlinDays(dateKey, days) {
  return Temporal.PlainDate.from(dateKey).add({ days }).toString();
}

export function berlinDateForDisplay(dateKey) {
  const instant = berlinWallTimeToInstant(dateKey, "12:00");
  return new Date(Number(instant.epochMilliseconds));
}
