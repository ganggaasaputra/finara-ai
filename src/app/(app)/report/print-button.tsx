"use client";

import { DownloadIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

/** Membuka dialog cetak browser; dari sana laporan bisa disimpan sebagai PDF. */
export function PrintButton() {
  const t = useT();
  return (
    <button type="button" aria-label={t("Simpan PDF")} onClick={() => window.print()} title={t('Di dialog cetak, pilih "Simpan sebagai PDF" sebagai printer.')} className="btn btn-primary min-h-10! px-4! text-sm">
      <DownloadIcon width={18} height={18} className="max-md:hidden" />
      <span className="md:hidden">PDF</span>
      <span className="max-md:hidden">{t("Simpan PDF")}</span>
    </button>
  );
}
