import { monthRange, toWib, wibMonth } from "@/lib/dates";

/** Bulan berjalan (WIB) dan sisa harinya. Hari ini dihitung masih bisa dipakai. */
export function monthProgress(now = new Date()) {
  const month = wibMonth(now);
  const { start, end } = monthRange(month);
  const daysInMonth = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return { month, daysLeft: daysInMonth - toWib(now).getUTCDate() + 1 };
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
