import type { ReactNode } from "react";
import { CheckIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import type { BillItem } from "@/lib/finance/installments";
import { monthLabel } from "@/lib/finance/pace";
import type { T } from "@/lib/i18n/translate";

const badge = "shrink-0 rounded-full px-2 py-0.5 text-[0.625rem] font-medium";

type Props = {
  bills: BillItem[];
  t: T;
  /** Kode bahasa untuk nama bulan, misalnya "id-ID". */
  tag: string;
  heading?: "h2" | "h3";
  /** Tombol ubah, bayar, dan hapus. Tanpa ketiganya kartu ini hanya informasi, seperti di Statistik. */
  edit?: (bill: BillItem) => ReactNode;
  pay?: (bill: BillItem) => ReactNode;
  remove?: (bill: BillItem) => ReactNode;
  /** Isi di bawah daftar. */
  children?: ReactNode;
};

/** Daftar tagihan dan cicilan bulan ini beserta kemajuan tenornya. */
export function BillsCard({ bills, t, tag, heading: Heading = "h2", edit, pay, remove, children }: Props) {
  const running = bills.filter((b) => b.plan && !b.plan.completed);
  return (
    <div className="card p-4">
      <Heading className="font-display text-base font-semibold">{t("Tagihan dan cicilan")}</Heading>
      {running.length > 0 && (
        <p className="mt-1 text-xs text-muted">
          {t("Sisa {count} cicilan berjalan:", { count: running.length })}{" "}
          <strong className="text-ink">{formatRupiah(running.reduce((s, b) => s + (b.plan?.remainingAmount ?? 0), 0))}</strong>
        </p>
      )}
      {bills.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{t("Belum ada tagihan atau cicilan.")}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {bills.map((b, i) => (
            <li key={b.id} className="rise relative py-3" style={{ animationDelay: `${Math.min(i, 9) * 50}ms` }}>
              {/* Menutupi seluruh baris; tombol Bayar dan Hapus ada di atasnya. */}
              {!b.plan?.completed && edit?.(b)}
              <div className="flex items-center gap-2">
                {/* Tombol Bayar turun ke bawah namanya hanya bila tidak muat sebaris. */}
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="min-w-0 flex-[1_1_9rem]">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="line-clamp-2 min-w-0 wrap-anywhere text-sm font-semibold">{b.name}</p>
                      {b.plan && <span className={`${badge} bg-accent-soft text-accent`}>{t("Cicilan")}</span>}
                      {b.overdue && <span className={`${badge} bg-over-soft text-over`}>{t("Terlambat")}</span>}
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {t("Tanggal {due}", { due: b.due })} · {formatRupiah(b.amount)}
                      {b.plan ? t("/bln") : ""}
                    </p>
                    {b.later && <p className="text-xs font-medium text-accent">{t("Pembayaran pertama bulan depan")}</p>}
                  </div>
                  {b.paid ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gain-soft px-3 py-1 text-xs font-medium text-gain">
                      <CheckIcon width={12} height={12} />
                      {b.plan?.completed ? t("Selesai") : t("Lunas")}
                    </span>
                  ) : pay ? (
                    <div className="relative">{pay(b)}</div>
                  ) : (
                    !b.later && !b.overdue && <span className="shrink-0 text-xs font-medium text-muted">{t("Belum dibayar")}</span>
                  )}
                </div>
                {remove && <div className="relative">{remove(b)}</div>}
              </div>
              {b.plan && <PlanProgress plan={b.plan} t={t} tag={tag} />}
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}

function PlanProgress({ plan, t, tag }: { plan: NonNullable<BillItem["plan"]>; t: T; tag: string }) {
  const percent = (plan.paidCount / plan.total) * 100;
  return (
    <div className="mt-3 rounded-2xl bg-accent-soft/60 p-3">
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="font-medium">{t("{paidCount} dari {total} bulan terbayar", { paidCount: plan.paidCount, total: plan.total })}</span>
        <span className="tabular-nums text-muted">{Math.round(percent)}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={t("{paidCount} dari {total} bulan", { paidCount: plan.paidCount, total: plan.total })}>
        <div className={`fill-grow h-full rounded-full ${plan.completed ? "bg-gain" : "bg-accent"}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs text-muted">
        {plan.finishMonth
          ? t("Sisa {months} bulan ({amount}), selesai sekitar {month}.", {
              months: plan.remainingMonths,
              amount: formatRupiah(plan.remainingAmount),
              month: monthLabel(plan.finishMonth, tag),
            })
          : t("Semua cicilan sudah lunas.")}
      </p>
    </div>
  );
}
