import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";
import { EN } from "./en";
import { makeT, type Dict, type T } from "./translate";

/** Kamus untuk satu bahasa. Bahasa Indonesia kosong karena teks sumbernya sudah Indonesia. */
export function dictionaryFor(locale: Locale): Dict {
  return locale === "en" ? EN : {};
}

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Untuk komponen server, server action, dan route handler. */
export async function getI18n(): Promise<{ locale: Locale; t: T }> {
  const locale = await getLocale();
  return { locale, t: makeT(dictionaryFor(locale)) };
}

export async function getT(): Promise<T> {
  return (await getI18n()).t;
}
