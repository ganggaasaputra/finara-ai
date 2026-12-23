import { currentMonth, monthRange } from "@/lib/dates";

/** Posisi hari ini di dalam bulan berjalan (WIB). Hari ini dihitung masih bisa dipakai. */
export function monthProgress(now = new Date()) {
  const month = currentMonth(now);
  const { start, end } = monthRange(month);
  const daysInMonth = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  const day = new Date(now.getTime() + 7 * 3600 * 1000).getUTCDate();
  return {
    month,
    day,
    daysInMonth,
    daysLeft: daysInMonth - day + 1,
    elapsedPct: Math.round((day / daysInMonth) * 100),
  };
}

function fmt(month: string, style: "long" | "short", tag: string) {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(tag, {
    month: style,
    ...(style === "long" ? { year: "numeric" as const } : {}),
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/** "2026-12" -> "Desember 2026" */
export const monthLabel = (month: string, tag = "id-ID") => fmt(month, "long", tag);

/** "2026-12" -> "Des" */
export const shortMonth = (month: string, tag = "id-ID") => fmt(month, "short", tag);
