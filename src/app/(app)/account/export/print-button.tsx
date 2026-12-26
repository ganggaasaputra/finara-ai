"use client";

import { useT } from "@/lib/i18n/provider";

/** Membuka dialog cetak browser; dari sana laporan bisa disimpan sebagai PDF. */
export function PrintButton({ className }: { className: string }) {
  const t = useT();
  return (
    <button type="button" onClick={() => window.print()} className={`btn btn-primary ${className}`}>
      {t("Simpan sebagai PDF")}
    </button>
  );
}
