import { TX_KINDS } from "@/components/ui";
import { tr } from "@/lib/i18n/translate";

/** Tab di halaman Statistik. Dipakai server (memilih data) dan browser (menunya). */
export const TABS = [
  { id: "keluar", label: tr("Pengeluaran"), ...TX_KINDS.keluar },
  { id: "masuk", label: tr("Pemasukan"), ...TX_KINDS.masuk },
  { id: "tagihan", label: tr("Tagihan"), ...TX_KINDS.tagihan },
  { id: "tabungan", label: tr("Tabungan"), ...TX_KINDS.tabungan },
] as const;
export type Tab = (typeof TABS)[number]["id"];
