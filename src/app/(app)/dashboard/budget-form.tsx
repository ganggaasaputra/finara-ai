"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { CategoryChip, Collapse, digits, fieldBox, fieldInput, fieldLabel, grouped, QuickChip, SaveButton } from "@/components/form";
import { ChevronIcon, PieIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { useT } from "@/lib/i18n/provider";

type Props = {
  month: string;
  categories: { id: string; name: string }[];
  /** Total batas dan pemakaian semua budget bulan ini. 0 berarti belum ada budget. */
  limit: number;
  spent: number;
  action: (formData: FormData) => void | Promise<void>;
};

const QUICK = [500_000, 1_000_000, 2_000_000];

/** Kartu atur budget: membuka dengan animasi, kategori berupa pilihan, nominal diformat saat diketik. */
export function BudgetForm({ month, categories, limit, spent, action }: Props) {
  const t = useT();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const hasBudget = limit > 0;
  const pct = hasBudget ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
  const over = hasBudget && spent > limit;
  const ready = categoryId !== "" && Number(amount) > 0;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || pending) return;
    const fd = new FormData();
    fd.set("categoryId", categoryId);
    fd.set("limit", amount);
    start(async () => {
      await action(fd);
      setAmount("");
      setSaved(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 2200);
    });
  }

  return (
    <section id="budget" aria-label={t("Budget")} className="card mt-4 overflow-hidden md:mt-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 p-4 text-left transition active:bg-accent-soft/60"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <PieIcon width={20} height={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{hasBudget ? t("Ubah budget") : t("Atur budget")}</span>
          <span className="block truncate text-xs text-muted">
            {hasBudget
              ? t("{spent} dari {limit} terpakai", { spent: formatRupiah(spent), limit: formatRupiah(limit) })
              : t("Tetapkan batas per kategori untuk {month}", { month })}
          </span>
        </span>
        <ChevronIcon className={`shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-90" : ""}`} />
      </button>

      {hasBudget && (
        <div className="px-4 pb-4" aria-hidden="true">
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className={`fill-grow h-full rounded-full ${over ? "bg-over" : "bg-accent"}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <Collapse id={panelId} open={open}>
        <form onSubmit={submit} className="flex flex-col gap-4 border-t border-line p-4">
          <fieldset className="min-w-0">
            <legend className={fieldLabel}>{t("Kategori")}</legend>
            {categories.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t("Belum ada kategori pengeluaran.")}</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <CategoryChip key={c.id} active={c.id === categoryId} onClick={() => setCategoryId(c.id)}>
                    {t(c.name)}
                  </CategoryChip>
                ))}
              </div>
            )}
          </fieldset>

          <div>
            <label htmlFor={`${panelId}-limit`} className={fieldLabel}>
              {t("Batas bulan ini")}
            </label>
            <div className={fieldBox}>
              <span className="text-sm font-semibold text-muted">Rp</span>
              <input
                id={`${panelId}-limit`}
                ref={input}
                value={grouped(amount)}
                onChange={(e) => setAmount(digits(e.target.value))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                className={`${fieldInput} font-semibold tabular-nums`}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK.map((n) => (
                <QuickChip
                  key={n}
                  active={Number(amount) === n}
                  onClick={() => {
                    setAmount(String(n));
                    input.current?.focus();
                  }}
                >
                  {formatRupiah(n)}
                </QuickChip>
              ))}
            </div>
          </div>

          <SaveButton disabled={!ready} pending={pending} saved={saved}>
            {t("Simpan budget")}
          </SaveButton>
          <p className="sr-only" aria-live="polite">
            {saved ? t("Budget tersimpan") : ""}
          </p>
        </form>
      </Collapse>
    </section>
  );
}
