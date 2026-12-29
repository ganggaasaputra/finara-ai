import { monthRange, toWib, wibMonth } from "@/lib/dates";

/** Budget yang terpakai sebanyak ini (persen) mulai ditandai, baik di halamannya maupun di Beranda. */
export const NEARLY_USED = 80;

/** Bagian dalam persen, siap tampil. Bagian yang sangat kecil ditulis "<1", supaya tidak terlihat seperti nol. */
export function percentText(part: number, whole: number) {
  const pct = Math.round((part / Math.max(whole, 1)) * 100);
  return part > 0 && pct === 0 ? "<1" : String(pct);
}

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
