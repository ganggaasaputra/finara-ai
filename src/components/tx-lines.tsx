import type { ReactNode } from "react";
import { formatRupiah } from "@/lib/dates";

/**
 * Dua baris teks sebuah catatan uang. Kiri: nama dan keterangannya. Kanan, rata kanan: nominal dan sumber dananya.
 * Bagian kanan yang tidak muat turun ke baris berikutnya, jadi nominal dan sumber dana tidak pernah terpotong oleh nama.
 */
export function TxLines({ title, amount, income, detail, fund }: { title: string; amount: number; income: boolean; detail: string; fund?: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <p className="min-w-0 flex-[1_1_5rem] truncate text-[0.9375rem] font-semibold">{title}</p>
        <p className={`ml-auto whitespace-nowrap text-[0.9375rem] font-semibold tabular-nums ${income ? "text-gain" : "text-over"}`}>
          {income ? "+" : "−"}
          {formatRupiah(amount)}
        </p>
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[0.8125rem] text-muted">
        <p className="max-w-full truncate">{detail}</p>
        {fund && <div className="ml-auto flex min-w-0 max-w-full">{fund}</div>}
      </div>
    </div>
  );
}
