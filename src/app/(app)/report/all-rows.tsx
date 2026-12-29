"use client";

import { useState, type ReactNode } from "react";
import { useT } from "@/lib/i18n/provider";

/**
 * Daftar panjang: di layar sebagian dulu, di kertas selalu semuanya. Baris yang disimpan dulu memakai kelas
 * `in-data-short:hidden print:flex!`.
 */
export function AllRows({ count, children }: { count: number; children: ReactNode }) {
  const t = useT();
  const [all, setAll] = useState(false);
  return (
    <div data-short={all ? undefined : true}>
      {children}
      <div className="no-print mt-3 text-center">
        <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className="btn btn-quiet min-h-10! px-5! text-sm">
          {all ? t("Tampilkan lebih sedikit") : t("Tampilkan semua {count} transaksi", { count })}
        </button>
      </div>
    </div>
  );
}
