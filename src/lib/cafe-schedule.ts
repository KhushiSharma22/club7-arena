const QUARTER_HOUR_MS = 15 * 60 * 1000;
const KOLKATA_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function minutesInKolkata(timestamp: number) {
  const parts = KOLKATA_TIME.formatToParts(timestamp);
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  return hour * 60 + minute;
}

export function isCafeServingTime(timestamp: number) {
  const minutes = minutesInKolkata(timestamp);
  return minutes >= 14 * 60 && minutes <= 23 * 60;
}

export function cafeServingTimes(startsAt: number, endsAt: number) {
  const times: number[] = [];
  const firstQuarter = Math.ceil(startsAt / QUARTER_HOUR_MS) * QUARTER_HOUR_MS;
  for (let timestamp = firstQuarter; timestamp <= endsAt; timestamp += QUARTER_HOUR_MS) {
    if (isCafeServingTime(timestamp)) times.push(timestamp);
  }
  return times;
}
