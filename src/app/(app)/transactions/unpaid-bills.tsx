import Link from "@/components/link";
import { CategoryAvatar } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import type { BillState } from "@/lib/finance/installments";
import type { T } from "@/lib/i18n/translate";

export type UnpaidBill = { id: string; name: string; amount: number; state: BillState };

/** Tagihan yang belum dibayar bulan ini, ditampilkan di atas riwayat pembayarannya. */
export function UnpaidBills({ bills, t, payBill }: { bills: UnpaidBill[]; t: T; payBill: (formData: FormData) => void | Promise<void> }) {
  if (bills.length === 0) return null;
  return (
    <div>
      <div className="flex items-baseline justify-between px-1 pb-2 pt-4 text-sm">
        <h3 className="font-bold text-muted">{t("Belum dibayar")}</h3>
        <Link href="/spending?tab=tagihan" className="font-medium text-accent">
          {t("Lihat tagihan")}
        </Link>
      </div>
      <ul className="card divide-y divide-line px-4">
        {bills.map(({ id, name, amount, state }) => (
          <li key={id} className="flex items-center gap-3 py-3">
            <CategoryAvatar name="Tagihan" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{name}</p>
              <p className="text-sm text-muted">
                {t("Tanggal {due}", { due: state.due })} · {formatRupiah(amount)}
                {state.plan ? t("/bln") : ""}
              </p>
              {state.later && <p className="text-sm font-medium text-accent">{t("Pembayaran pertama bulan depan")}</p>}
              {state.overdue && <p className="text-sm font-medium text-over">{t("Terlambat")}</p>}
            </div>
            <form action={payBill} className="shrink-0">
              <input type="hidden" name="id" value={id} />
              <button className="btn btn-primary" style={{ minHeight: 36, padding: "0 14px", fontSize: "0.8125rem" }} aria-label={`${t("Bayar")} ${name}`}>
                {t("Bayar")}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
