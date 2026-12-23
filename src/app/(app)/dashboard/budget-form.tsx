"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { CheckIcon, ChevronIcon, PieIcon } from "@/components/ui";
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
const digits = (s: string) => s.replace(/\D/g, "").slice(0, 10);
const grouped = (s: string) => (s ? Number(s).toLocaleString("id-ID") : "");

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

      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <form onSubmit={submit} className="flex flex-col gap-4 border-t border-line p-4">
            <fieldset className="min-w-0">
              <legend className="text-xs font-medium text-muted">{t("Kategori")}</legend>
              {categories.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t("Belum ada kategori pengeluaran.")}</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const on = c.id === categoryId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setCategoryId(c.id)}
                        className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition duration-200 active:scale-95 ${
                          on ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-muted hover:border-accent hover:text-accent"
                        }`}
                      >
                        {t(c.name)}
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>

            <div>
              <label htmlFor={`${panelId}-limit`} className="text-xs font-medium text-muted">
                {t("Batas bulan ini")}
              </label>
              <div className="mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
                <span className="text-sm font-semibold text-muted">Rp</span>
                <input
                  id={`${panelId}-limit`}
                  ref={input}
                  value={grouped(amount)}
                  onChange={(e) => setAmount(digits(e.target.value))}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  className="bare-input h-12 w-full min-w-0 bg-transparent text-base font-semibold tabular-nums placeholder:text-muted/60"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setAmount(String(n));
                      input.current?.focus();
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition duration-200 active:scale-95 ${
                      Number(amount) === n ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent"
                    }`}
                  >
                    {formatRupiah(n)}
                  </button>
                ))}
              </div>
            </div>

            <button
              className="btn btn-primary"
              disabled={!ready || pending}
              style={saved ? { background: "#2e7d32", borderColor: "#2e7d32" } : undefined}
            >
              {pending ? (
                <>
                  <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  {t("Menyimpan")}
                </>
              ) : saved ? (
                <span className="rise inline-flex items-center gap-2">
                  <CheckIcon width={18} height={18} />
                  {t("Tersimpan")}
                </span>
              ) : (
                t("Simpan budget")
              )}
            </button>
            <p className="sr-only" aria-live="polite">
              {saved ? t("Budget tersimpan") : ""}
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
