"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { AmountField, CategoryChip, Collapse, fieldLabel, QuickChip, SaveButton } from "@/components/form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Alert, CategoryLabel, ChevronIcon, PieIcon, TrashIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import { useT } from "@/lib/i18n/provider";

export type ActiveBudget = { categoryId: string; name: string; emoji: string | null; limit: number; spent: number };

type Action = (formData: FormData) => Promise<{ error?: string }>;

type Props = {
  categories: { id: string; name: string; emoji: string | null }[];
  /** Budget yang berlaku bulan ini, termasuk yang berlanjut dari bulan lalu. */
  budgets: ActiveBudget[];
  /** Total batas dan pemakaian semua budget bulan ini. 0 berarti belum ada budget. */
  limit: number;
  spent: number;
  save: Action;
  remove: Action;
};

const QUICK = [500_000, 1_000_000, 2_000_000];

/** Kartu atur budget: daftar budget yang aktif, lalu form untuk memasang atau mengubahnya. */
export function BudgetForm({ categories, budgets, limit, spent, save, remove }: Props) {
  const t = useT();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [saved, setSaved] = useState(false);
  const [deleted, setDeleted] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const card = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Tombol "Atur budget" di kartu sorotan: formulirnya dibuka, dan layar digeser sampai seluruhnya terlihat.
  useEffect(() => {
    const openFromLink = (e: MouseEvent) => {
      if (!(e.target as Element).closest('a[href="#budget"]')) return;
      e.preventDefault();
      setOpen(true);
      card.current?.querySelector("button")?.focus({ preventScroll: true });
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      const show = () => card.current?.scrollIntoView({ block: "nearest", behavior });
      show();
      // Sekali lagi setelah terbuka penuh, karena sebelumnya halamannya belum cukup panjang.
      setTimeout(show, 320);
    };
    document.addEventListener("click", openFromLink);
    return () => document.removeEventListener("click", openFromLink);
  }, []);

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
    setError("");
    setDeleted("");
    start(async () => {
      const result = await attempt(save(fd), t);
      if (result.error) return setError(result.error);
      setAmount("");
      setSaved(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 2200);
    });
  }

  function change(b: ActiveBudget) {
    setCategoryId(b.categoryId);
    setAmount(String(b.limit));
    setError("");
    input.current?.focus();
  }

  function drop(b: ActiveBudget) {
    const fd = new FormData();
    fd.set("categoryId", b.categoryId);
    setError("");
    start(async () => {
      const result = await attempt(remove(fd), t);
      if (result.error) return setError(result.error);
      setDeleted(t("Budget {category} dihapus", { category: t(b.name) }));
    });
  }

  return (
    <section ref={card} id="budget" aria-label={t("Budget")} className="card mt-4 scroll-mt-24 scroll-mb-28 overflow-hidden md:mt-0 md:scroll-mb-6">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-[inherit] p-4 text-left transition focus-visible:-outline-offset-2! active:bg-accent-soft/60"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <PieIcon width={20} height={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{hasBudget ? t("Ubah budget") : t("Atur budget")}</span>
          <span className="block text-xs text-muted">
            {hasBudget
              ? t("{spent} dari {limit} terpakai", { spent: formatRupiah(spent), limit: formatRupiah(limit) })
              : t("Pasang batas pengeluaran per kategori")}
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
        {budgets.length > 0 && (
          <ul aria-label={t("Budget aktif")} className="divide-y divide-line border-t border-line px-4">
            {budgets.map((b) => (
              <li key={b.categoryId} className="flex items-center gap-1 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    <CategoryLabel name={b.name} emoji={b.emoji}>{t(b.name)}</CategoryLabel>
                  </p>
                  <p className="text-xs tabular-nums text-muted">
                    <span className={b.spent > b.limit ? "text-over" : ""}>{formatRupiah(b.spent)}</span> / {formatRupiah(b.limit)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => change(b)}
                  aria-label={t("Ubah budget {category}", { category: t(b.name) })}
                  className="min-h-9 shrink-0 rounded-full px-3 text-sm font-medium text-accent transition hover:bg-accent-soft active:scale-95"
                >
                  {t("Ubah")}
                </button>
                <ConfirmDelete
                  onConfirm={() => drop(b)}
                  disabled={pending}
                  label={t("Hapus budget {category}", { category: t(b.name) })}
                  title={t("Hapus budget?")}
                  description={t("Budget {category} berhenti mulai bulan ini. Catatan pengeluaranmu tetap ada.", { category: t(b.name) })}
                  className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90 disabled:opacity-50"
                >
                  <TrashIcon width={18} height={18} />
                </ConfirmDelete>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submit} className="flex flex-col gap-4 border-t border-line p-4">
          <fieldset className="min-w-0">
            <legend className={fieldLabel}>{t("Kategori")}</legend>
            {categories.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t("Belum ada kategori pengeluaran.")}</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <CategoryChip key={c.id} active={c.id === categoryId} onClick={() => setCategoryId(c.id)}>
                    <CategoryLabel name={c.name} emoji={c.emoji}>{t(c.name)}</CategoryLabel>
                  </CategoryChip>
                ))}
              </div>
            )}
          </fieldset>

          <div>
            <AmountField id={`${panelId}-limit`} ref={input} label={t("Batas per bulan")} value={amount} onChange={setAmount} />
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

          <p className="text-xs text-muted">{t("Berlaku tiap bulan sampai kamu ubah atau hapus.")}</p>
          {error && <Alert tone="error">{error}</Alert>}
          <SaveButton disabled={!ready} pending={pending} saved={saved}>
            {t("Simpan budget")}
          </SaveButton>
          <p className="sr-only" aria-live="polite">
            {saved ? t("Budget tersimpan") : deleted}
          </p>
        </form>
      </Collapse>
    </section>
  );
}
