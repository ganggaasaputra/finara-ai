"use client";

import { FundDialog } from "@/components/source-picker";
import { formatRupiah } from "@/lib/dates";
import type { Source } from "@/lib/finance/sources";
import { useT } from "@/lib/i18n/provider";

/** Tombol Bayar di daftar tagihan: menanyakan sumber dananya, lalu menandai lunas. */
export function PayBillButton({
  bill,
  sources,
  action,
}: {
  bill: { id: string; name: string; amount: number };
  sources: Source[];
  action: (formData: FormData) => void | Promise<void>;
}) {
  const t = useT();
  return (
    <FundDialog
      action={action}
      fields={{ id: bill.id }}
      sources={sources}
      type="EXPENSE"
      label={`${t("Bayar")} ${bill.name}`}
      title={t("Tandai {name} lunas?", { name: bill.name })}
      description={t("{amount} dicatat sebagai pengeluaran. Tidak ada uang yang dikirim.", { amount: formatRupiah(bill.amount) })}
      confirmText={t("Tandai lunas")}
      className="btn btn-primary shrink-0"
      style={{ minHeight: 36, padding: "0 14px", fontSize: "0.8125rem" }}
    >
      {t("Bayar")}
    </FundDialog>
  );
}
