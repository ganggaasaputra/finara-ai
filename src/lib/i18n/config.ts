// Pengaturan bahasa. Teks sumber aplikasi ditulis dalam bahasa Indonesia; bahasa lain
// diterjemahkan lewat kamus (lihat translate.ts dan en.ts).
export const LOCALES = ["id", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "locale";

/** Kode bahasa untuk Intl (tanggal dan angka). */
export const INTL_TAG: Record<Locale, string> = { id: "id-ID", en: "en-US" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
