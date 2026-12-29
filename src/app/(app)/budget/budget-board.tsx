"use client";

import { useState, useTransition } from "react";
import { FeatureHeader } from "@/components/feature-header";
import { GoalIcon } from "@/components/feature-icons";
import { FinaraBot } from "@/components/finara-bot";
import Link from "@/components/link";
import { useSheet } from "@/components/modal";
import { useNotice } from "@/components/notice";
import { BudgetIcon, CategoryLabel, ChevronIcon, FitLine, Meter, PlusIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import { NEARLY_USED } from "@/lib/finance/pace";
import { useT } from "@/lib/i18n/provider";
import { suggestPlan } from "./actions";
import { BudgetForm } from "./budget-form";
import { PlanDialog, type PlanState } from "./plan-dialog";

/** Satu kategori pengeluaran. `limit` null berarti belum dibatasi; `average` = rata-rata tiga bulan terakhir. */
export type BudgetRow = { id: string; name: string; emoji: string | null; average: number; limit: number | null; spent: number };
type Limited = BudgetRow & { limit: number };

type Props = {
  month: string;
  /** Hari ini dan jumlah hari bulan ini. */
  day: number;
  days: number;
  rows: BudgetRow[];
  allowance: number | null;
  /** Sisa budget tanpa budget tagihan. Minus bila sudah lewat. */
  dailyLeft: number | null;
  /** Yang bisa ditabung sebulan kalau semua budget ditepati. null bila belum bisa dihitung. */
  room: number | null;
  /** Setoran semua target per bulan. */
  goals: number;
};

const MAX_UNLIMITED = 4;

export function BudgetBoard({ month, day, days, rows, allowance, dailyLeft, room, goals }: Props) {
  const t = useT();
  const [notice, showNotice] = useNotice();
  const sheet = useSheet<{ kind: "form"; row?: BudgetRow } | { kind: "plan" }>();
  const [plan, setPlan] = useState<PlanState | null>(null);
  const [, start] = useTransition();

  const percent = (b: Limited) => Math.round((b.spent / b.limit) * 100);
  const budgets = rows.filter((r): r is Limited => r.limit !== null).sort((a, b) => percent(b) - percent(a));
  const others = rows.filter((r) => r.limit === null);
  const unlimited = others.filter((r) => r.average > 0 || r.spent > 0).sort((a, b) => Math.max(b.average, b.spent) - Math.max(a.average, a.spent));
  const limit = budgets.reduce((sum, b) => sum + b.limit, 0);
  const spent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const left = limit - spent;
  const used = limit > 0 ? Math.round((spent / limit) * 100) : 0;

  function suggest() {
    setPlan({ state: "loading" });
    start(async () => {
      const result = await attempt(suggestPlan(), t);
      setPlan(result.plan ? { state: "ready", plan: result.plan, at: Date.now() } : { state: "error", error: result.error ?? "" });
    });
  }

  /** Usulan yang belum dipakai dibuka lagi apa adanya, jadi jatah AI tidak terpakai dua kali. */
  function openPlan() {
    sheet.open({ kind: "plan" });
    if (plan?.state === "loading" || (plan?.state === "ready" && !plan.used)) return;
    suggest();
  }

  function allowanceText(amount: number) {
    // Sisa budgetnya masih ada, tetapi tinggal untuk tagihan.
    if (left >= 0 && dailyLeft !== null && dailyLeft < 0) return t("Di luar tagihan, lewat {amount}", { amount: formatRupiah(-dailyLeft) });
    return amount > 0 ? t("Jatah {amount} per hari", { amount: formatRupiah(amount) }) : t("Jatah harian sudah habis");
  }

  function status(b: Limited) {
    if (b.spent > b.limit) return { text: t("Lewat {amount}", { amount: formatRupiah(b.spent - b.limit) }), tone: "text-over", bar: "bg-over" };
    if (percent(b) >= NEARLY_USED) return { text: t("Sisa {amount}", { amount: formatRupiah(b.limit - b.spent) }), tone: "text-warning", bar: "bg-warning-fill" };
    return { text: t("Sisa {amount}", { amount: formatRupiah(b.limit - b.spent) }), tone: "text-muted", bar: "bg-accent" };
  }

  const dialogs = (
    <>
      {sheet.value?.kind === "form" && <BudgetForm key={sheet.key} row={sheet.value.row} choices={others} onSaved={showNotice} onClosed={sheet.closed} />}
      {sheet.value?.kind === "plan" && plan && (
        <PlanDialog
          key={sheet.key}
          current={plan}
          onRetry={suggest}
          onSaved={(text) => {
            setPlan((now) => (now?.state === "ready" ? { ...now, used: true } : now));
            showNotice(text);
          }}
          onClosed={sheet.closed}
        />
      )}
    </>
  );

  if (budgets.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
        <FeatureHeader title={t("Budget")} />
        {notice}
        <section className="rise card flex flex-col items-center px-5 py-10 text-center">
          <BudgetIcon width={48} height={48} className="text-accent" />
          <h2 className="mt-3 font-display text-lg font-semibold">{t("Beri batas untuk belanjamu")}</h2>
          <p className="mt-1 max-w-sm text-pretty text-sm text-muted">{t("Finara menyusunnya dari kebiasaan, tagihan, dan targetmu. Kamu tinggal memeriksa.")}</p>
          <button type="button" onClick={openPlan} className="btn btn-primary mt-5">
            <FinaraBot size={24} />
            {t("Buatkan budget")}
          </button>
          {others.length > 0 && (
            <button type="button" onClick={() => sheet.open({ kind: "form" })} className="btn btn-quiet mt-2">
              {t("Atur sendiri")}
            </button>
          )}
        </section>
        {dialogs}
      </div>
    );
  }

  return (
    // HP: satu kolom. Layar lebar: ringkasan dan bantuan AI di kolom kanan, daftar budget di kiri.
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={t("Budget")}>
        {others.length > 0 && (
          <button type="button" aria-label={t("Tambah budget")} onClick={() => sheet.open({ kind: "form" })} className="btn btn-primary min-h-10! px-0! max-md:w-10 md:px-5!">
            <PlusIcon width={18} height={18} />
            <span className="max-md:sr-only">{t("Tambah budget")}</span>
          </button>
        )}
      </FeatureHeader>
      {notice}

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
        <div className="flex flex-col gap-4 md:col-start-2 md:gap-5">
          <section aria-label={t("Budget bulan ini")} className="rise glass-rim rounded-[32px] bg-hero p-5 text-hero-ink">
            <p className="text-xs text-hero-sub md:text-sm">{month}</p>
            <p className="mt-1 font-display text-3xl font-semibold">
              <FitLine text={formatRupiah(Math.abs(left))} />
            </p>
            <p className="text-xs text-hero-sub">{left >= 0 ? t("Sisa budget") : t("Lewat dari budget")}</p>
            <div className="relative mt-4" role="img" aria-label={t("{pct} persen", { pct: used })}>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
                <div className="fill-grow h-full rounded-full bg-white" style={{ width: `${Math.min(100, used)}%`, animationDelay: "200ms" }} />
              </div>
              <span className="absolute -inset-y-1 w-0.5 rounded-full bg-[#ffd91c]" style={{ left: `calc(${(day / days) * 100}% - 1px)` }} />
            </div>
            <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-xs text-hero-sub">
              <p>{t("{pct}% terpakai", { pct: used })}</p>
              <p className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-0.5 rounded-full bg-[#ffd91c]" />
                {t("Hari ke-{day} dari {days}", { day, days })}
              </p>
            </div>
            {allowance !== null && <p className="glass-clear mt-4 inline-block rounded-full px-3 py-1 text-xs">{allowanceText(allowance)}</p>}
          </section>

          {room !== null && (
            <Link href="/goals" className="rise card flex items-center gap-3 p-4 md:transition-colors md:hover:text-accent" style={{ animationDelay: "70ms" }}>
              <GoalIcon width={28} height={28} className={`shrink-0 ${room < goals || room < 0 ? "text-warning" : "text-gain"}`} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {room >= 0 ? t("Bisa menabung {amount} per bulan", { amount: formatRupiah(room) }) : t("Budgetmu melebihi pemasukan {amount}", { amount: formatRupiah(-room) })}
                </span>
                <span className="block text-xs text-muted">
                  {goals === 0
                    ? t("Kalau budgetnya ditepati. Mau dipakai untuk target apa?")
                    : room >= goals
                      ? t("Kalau budgetnya ditepati. Cukup untuk setoran target, {need}.", { need: formatRupiah(goals) })
                      : t("Setoran targetmu {need} per bulan, jadi budgetnya perlu dikurangi.", { need: formatRupiah(goals) })}
                </span>
              </span>
              <ChevronIcon width={16} height={16} className="shrink-0 text-muted" />
            </Link>
          )}

          <section aria-label={t("Buatkan budget")} className="rise flex items-center gap-3 rounded-3xl bg-accent-soft p-4 [box-shadow:var(--glass-rim)]" style={{ animationDelay: "140ms" }}>
            <FinaraBot size={40} />
            <p className="min-w-0 flex-1 text-sm">{t("Finara bisa menyusun ulang budgetmu.")}</p>
            <button type="button" onClick={openPlan} className="btn btn-primary min-h-10! shrink-0 px-4! text-sm">
              {t("Buatkan")}
            </button>
          </section>
        </div>

        <div className="flex flex-col gap-4 md:col-start-1 md:row-start-1 md:gap-5">
          <ul aria-label={t("Budget aktif")} className="card divide-y divide-line px-4">
            {budgets.map((b, i) => {
              const { text, tone, bar } = status(b);
              const name = t(b.name);
              return (
                <li key={b.id} className="rise" style={{ animationDelay: `${80 + Math.min(i, 10) * 50}ms` }}>
                  <button type="button" aria-label={t("Ubah budget {category}", { category: name })} onClick={() => sheet.open({ kind: "form", row: b })} className="w-full py-3.5 text-left md:transition-colors md:hover:text-accent">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="min-w-0 truncate text-sm font-semibold">
                        <CategoryLabel name={b.name} emoji={b.emoji}>{name}</CategoryLabel>
                      </span>
                      <span className={`shrink-0 text-xs font-medium ${tone}`}>{text}</span>
                    </span>
                    <span className="my-2 block">
                      <Meter percent={percent(b)} label={t("{pct} persen", { pct: percent(b) })} tone={bar} delay={200 + i * 50} />
                    </span>
                    <span className="block text-xs tabular-nums text-muted">{t("{spent} dari {limit}", { spent: formatRupiah(b.spent), limit: formatRupiah(b.limit) })}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {unlimited.length > 0 && (
            <section aria-labelledby="belum-dibatasi">
              <h2 id="belum-dibatasi" className="px-1 text-sm font-bold text-muted">
                {t("Belum dibatasi")}
              </h2>
              <ul className="card mt-2 divide-y divide-line px-4">
                {unlimited.slice(0, MAX_UNLIMITED).map((r) => (
                  <li key={r.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        <CategoryLabel name={r.name} emoji={r.emoji}>{t(r.name)}</CategoryLabel>
                      </p>
                      <p className="text-xs text-muted">
                        {r.average > 0 ? t("Rata-rata {amount} per bulan", { amount: formatRupiah(r.average) }) : t("{amount} bulan ini", { amount: formatRupiah(r.spent) })}
                      </p>
                    </div>
                    <button type="button" aria-label={t("Batasi {category}", { category: t(r.name) })} onClick={() => sheet.open({ kind: "form", row: r })} className="btn btn-quiet min-h-9! px-4! text-[0.8125rem]!">
                      {t("Batasi")}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      {dialogs}
    </div>
  );
}
