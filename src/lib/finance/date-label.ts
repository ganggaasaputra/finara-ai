// Tulisan tanggal untuk dibaca pengguna. Tanggalnya sudah dalam WIB (YYYY-MM-DD), jadi tidak digeser lagi.

const day = (date: string) => new Date(`${date}T00:00:00Z`);

/** "22–28 Des", atau "29 Des – 4 Jan". */
export const rangeLabel = (from: string, to: string, tag: string) =>
  new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" }).formatRange(day(from), day(to));

/** "Senin, 4 Januari" */
export const longDate = (date: string, tag: string) => new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(day(date));

/** "28 Des 2026" */
export const shortDate = (date: string, tag: string) => new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(day(date));

/** Nama harinya saja: "Senin", atau satu huruf untuk grafik yang sempit. */
export const weekday = (date: string, tag: string, style: "narrow" | "long" = "long") => new Intl.DateTimeFormat(tag, { weekday: style, timeZone: "UTC" }).format(day(date));
