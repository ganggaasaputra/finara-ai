"use client";

import { createContext, useContext, useMemo } from "react";
import type { Locale } from "./config";
import { makeT, type Dict, type T } from "./translate";

type Value = { locale: Locale; t: T };

const I18nContext = createContext<Value | null>(null);

/** Dipasang sekali di layout utama. Kamus dikirim dari server supaya komponen klien ikut berbahasa. */
export function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, t: makeT(dict) }), [locale, dict]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function useI18n(): Value {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useT dipakai di luar I18nProvider");
  return value;
}

export const useT = (): T => useI18n().t;
export const useLocale = (): Locale => useI18n().locale;
