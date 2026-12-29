"use client";

import { useRef, useState, useTransition } from "react";
import { AiLoading } from "@/components/ai-loading";
import { FinaraBot } from "@/components/finara-bot";
import { digits, Spinner } from "@/components/form";
import { Modal, SheetActions } from "@/components/modal";
import { Alert, CategoryLabel, CheckIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import type { BudgetPlan } from "@/lib/finance/budget-plan";
import { useT } from "@/lib/i18n/provider";
import { savePlan } from "./actions";

/** Keadaan usulan dari AI. Disimpan di halamannya, jadi usulan yang belum dipakai (`used`) tidak hilang saat dialognya ditutup. */
export type PlanState = { state: "loading" } | { state: "error"; error: string } | { state: "ready"; plan: BudgetPlan; at: number; used?: boolean };

type Props = {
  current: PlanState;
  onRetry: () => void;
  onSaved: (message: string) => void;
  onClosed: () => void;
};

/** Usulan budget dari AI: ditinjau, diubah bila perlu, lalu dipasang sekaligus. */
export function PlanDialog({ current, onRetry, onSaved, onClosed }: Props) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <Modal ref={dialog} title={t("Usulan budget")} onClosed={onClosed}>
      {current.state === "loading" && <AiLoading>{t("Membaca kebiasaan belanjamu")}</AiLoading>}
      {current.state === "error" && (
        <div className="mt-4 flex flex-col gap-4">
          <Alert tone="error">{current.error}</Alert>
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            {t("Coba lagi")}
          </button>
        </div>
      )}
      {current.state === "ready" && (
        <Review
          key={current.at}
          plan={current.plan}
          onRetry={onRetry}
          onSaved={(text) => {
            onSaved(text);
            dialog.current?.close();
          }}
        />
      )}
    </Modal>
  );
}

function Review({ plan, onRetry, onSaved }: { plan: BudgetPlan; onRetry: () => void; onSaved: (message: string) => void }) {
  const t = useT();
  const [limits, setLimits] = useState(() => new Map(plan.rows.map((r) => [r.categoryId, String(r.limit)])));
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(() => new Set());
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const used = plan.rows.filter((r) => !skipped.has(r.categoryId));
  const amountOf = (id: string) => Number(limits.get(id) ?? 0);
  const total = used.reduce((sum, r) => sum + amountOf(r.categoryId), 0);
  const unlimited = plan.rest + plan.rows.filter((r) => skipped.has(r.categoryId)).reduce((sum, r) => sum + (r.current ?? r.average), 0);
  const left = plan.income - total - unlimited;
  const ready = used.length > 0 && used.every((r) => amountOf(r.categoryId) > 0);

  function toggle(id: string) {
    setSkipped((before) => {
      const next = new Set(before);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function save() {
    if (!ready || pending) return;
    setError("");
    start(async () => {
      const result = await attempt(savePlan(used.map((r) => ({ categoryId: r.categoryId, limit: amountOf(r.categoryId) }))), t);
      if (result.error) return setError(result.error);
      onSaved(result.ok ?? "");
    });
  }

  return (
    <div className="mt-3 flex flex-col gap-4">
      {plan.note && (
        <div className="flex items-start gap-3 rounded-2xl bg-accent-soft p-3">
          <FinaraBot size={28} />
          <p className="min-w-0 flex-1 self-center text-pretty text-sm">{plan.note}</p>
        </div>
      )}
      <ul className="-my-1 divide-y divide-line">
        {plan.rows.map((r) => {
          const off = skipped.has(r.categoryId);
          const name = t(r.name);
          return (
            <li key={r.categoryId} className="flex items-center gap-3 py-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={!off}
                aria-label={t("Pakai budget {category}", { category: name })}
                onClick={() => toggle(r.categoryId)}
                className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition after:absolute after:-inset-2.5 active:scale-90 ${off ? "border-muted/60 text-transparent" : "border-accent bg-accent text-accent-ink"}`}
              >
                <CheckIcon width={14} height={14} />
              </button>
              <div className={`min-w-0 flex-1 transition-opacity ${off ? "opacity-45" : ""}`}>
                <p className="truncate text-sm font-medium">
                  <CategoryLabel name={r.name} emoji={r.emoji}>{name}</CategoryLabel>
                </p>
                {r.reason && <p className="text-xs text-muted">{r.reason}</p>}
                {!off && r.spent > amountOf(r.categoryId) && <p className="text-xs text-warning">{t("Terpakai {amount}", { amount: formatRupiah(r.spent) })}</p>}
              </div>
              <span className={`flex h-10 w-31 shrink-0 items-center gap-1 rounded-xl border border-line bg-surface px-3 transition focus-within:border-accent ${off ? "opacity-45" : ""}`}>
                <span aria-hidden="true" className="text-xs font-semibold text-muted">
                  Rp
                </span>
                <input
                  aria-label={t("Batas {category}", { category: name })}
                  inputMode="numeric"
                  autoComplete="off"
                  disabled={off}
                  value={amountOf(r.categoryId) ? amountOf(r.categoryId).toLocaleString("id-ID") : ""}
                  onChange={(e) => setLimits((before) => new Map(before).set(r.categoryId, digits(e.target.value, 9)))}
                  // 16px di layar sentuh, supaya iPhone tidak memperbesar halaman saat kolomnya disentuh.
                  className="bare-input w-full min-w-0 bg-transparent text-right text-base font-semibold tabular-nums pointer-fine:text-sm"
                />
              </span>
            </li>
          );
        })}
      </ul>
      <dl aria-live="polite" className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
        <div>
          <dt className="text-xs text-muted">{t("Total budget")}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{formatRupiah(total)}</dd>
        </div>
        {plan.income > 0 && (
          <div>
            <dt className="text-xs text-muted">{left >= 0 ? t("Bisa ditabung") : t("Melebihi pemasukan")}</dt>
            <dd className={`mt-0.5 font-semibold tabular-nums ${left < plan.goals || left < 0 ? "text-warning" : "text-gain"}`}>{formatRupiah(Math.abs(left))}</dd>
          </div>
        )}
      </dl>
      {plan.goals > 0 && plan.income > 0 && left < plan.goals && <p className="-mt-2 text-xs text-warning">{t("Setoran targetmu {amount} per bulan.", { amount: formatRupiah(plan.goals) })}</p>}
      <SheetActions error={error}>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet flex-auto px-4!" disabled={pending} onClick={onRetry}>
            {t("Susun ulang")}
          </button>
          <button type="button" className="btn btn-primary flex-[2_1_auto] px-4!" disabled={!ready || pending} onClick={save}>
            {pending && <Spinner />}
            {t("Pakai budget ini")}
          </button>
        </div>
      </SheetActions>
    </div>
  );
}
