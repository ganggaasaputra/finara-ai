import { tr, type T } from "@/lib/i18n/translate";

// Halaman web yang boleh disebut Finara di chat. Bila disebut dengan bentuk `pagePhrase`, tulisannya menjadi tautan.

const APP_PAGES = [
  { name: tr("Transaksi"), href: "/transactions" },
  { name: tr("Impor mutasi"), href: "/transactions/import" },
  { name: tr("Tagihan"), href: "/transactions?jenis=tagihan#riwayat" },
  { name: tr("Statistik"), href: "/spending" },
  { name: tr("Laporan"), href: "/report" },
  { name: tr("Budget"), href: "/budget" },
  { name: tr("Target"), href: "/goals" },
  { name: tr("Skor Cash Flow"), href: "/score" },
  { name: tr("Cek Finansial"), href: "/checkup" },
  { name: tr("Konsultan"), href: "/consult" },
  { name: tr("Profil"), href: "/account" },
];

/** "halaman Budget", atau "Budget page" dalam bahasa Inggris. */
export const pagePhrases = (t: T) => APP_PAGES.map(({ name, href }) => ({ text: t("halaman {name}", { name: t(name) }), href }));
