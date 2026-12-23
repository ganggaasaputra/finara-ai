"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { CategoryChip, Collapse, digits, fieldBox, fieldInput, fieldLabel, grouped, QuickChip, SaveButton } from "@/components/form";
import { BoltIcon, CheckIcon, ChevronIcon, PlusIcon, StarsIcon } from "@/components/ui";
import { suggestByKeyword, type Kind } from "@/lib/finance/suggest";
import type { Suggestion } from "./actions";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

type Category = { id: string; name: string; kind: Kind };

type Props = {
  categories: Category[];
  /** Tanggal hari ini menurut WIB, format YYYY-MM-DD. */
  today: string;
  action: (formData: FormData) => void | Promise<void>;
  suggest: (note: string, kind: Kind) => Promise<Suggestion>;
};

const KIND_LABEL: Record<Kind, string> = { EXPENSE: tr("Pengeluaran"), INCOME: tr("Pemasukan") };

function yesterday(today: string) {
  return new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}

/** Form catat manual: jenis, jumlah, catatan dengan saran kategori, kategori, tanggal. */
export function ManualForm({ categories, today, action, suggest }: Props) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(today);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Saran AI: hasil disimpan per (jenis + catatan), jadi catatan yang sama tidak memanggil AI dua kali.
  const [results, setResults] = useState<Record<string, Suggestion>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const text = note.trim();
  const key = `${kind}:${text.toLowerCase()}`;
  const options = categories.filter((c) => c.kind === kind);

  // Tahap 1: kata kunci, instan dan gratis.
  const byRule = useMemo(() => {
    const hit = suggestByKeyword(text);
    const cat = hit && categories.find((c) => c.kind === hit.kind && c.name.toLowerCase() === hit.category.toLowerCase());
    return cat ? { categoryId: cat.id, category: cat.name, kind: cat.kind } : null;
  }, [text, categories]);

  // Tahap 2: bila tidak ada kata kunci yang cocok, tanya AI setelah pengguna berhenti mengetik.
  useEffect(() => {
    if (byRule || text.length < 4 || key in results) return;
    let stale = false;
    const t = setTimeout(async () => {
      setLoadingKey(key);
      const r = await suggest(text, kind).catch(() => null);
      if (stale) return;
      setResults((prev) => ({ ...prev, [key]: r }));
      setLoadingKey((k) => (k === key ? null : k));
    }, 900);
    return () => {
      stale = true;
      clearTimeout(t);
      setLoadingKey((k) => (k === key ? null : k));
    };
  }, [byRule, key, text, kind, suggest, results]);

  const suggestion = byRule ?? results[key] ?? null;
  const fromAi = !byRule && suggestion !== null;
  const loading = !byRule && !(key in results) && loadingKey === key;
  const applied = suggestion !== null && suggestion.categoryId === categoryId && suggestion.kind === kind;

  function chooseKind(next: Kind) {
    setKind(next);
    if (categories.find((c) => c.id === categoryId)?.kind !== next) setCategoryId("");
  }

  function apply() {
    if (!suggestion) return;
    setKind(suggestion.kind);
    setCategoryId(suggestion.categoryId);
  }

  const ready = Number(amount) > 0 && date !== "";

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || pending) return;
    const fd = new FormData();
    fd.set("type", kind);
    fd.set("amount", amount);
    fd.set("note", note.trim());
    fd.set("date", date);
    if (categoryId) fd.set("categoryId", categoryId);
    start(async () => {
      await action(fd);
      setAmount("");
      setNote("");
      setCategoryId("");
      setSaved(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 2200);
    });
  }

  return (
    <div id="manual" className="scroll-mt-24 border-t border-line pt-5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((v) => !v)}
        className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-1 text-left transition active:bg-accent-soft/60"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <PlusIcon width={22} height={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-bold">{t("Isi manual")}</span>
          <span className="block truncate text-xs text-muted">{t("Catat sendiri jumlah, kategori, dan tanggal")}</span>
        </span>
        <ChevronIcon className={`shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-90" : ""}`} />
      </button>

      {/* Ruang 8px di kiri-kanan supaya cincin fokus kolom isian tidak terpotong oleh overflow-hidden. */}
      <Collapse id={`${id}-panel`} open={open} className="-mx-2 px-2">
        <form onSubmit={submit} className="flex flex-col gap-5 pb-1 pt-5">
          <div role="radiogroup" aria-label={t("Jenis")} className="relative grid grid-cols-2 rounded-full bg-accent-soft p-1">
            <span
              aria-hidden="true"
              className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-accent shadow-sm transition-transform duration-300 ease-out ${kind === "INCOME" ? "translate-x-full" : ""}`}
            />
            {(["EXPENSE", "INCOME"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => chooseKind(k)}
                className={`relative z-10 rounded-full py-2 text-sm font-semibold transition-colors duration-300 active:scale-95 ${kind === k ? "text-accent-ink" : "text-accent"}`}
              >
                {t(KIND_LABEL[k])}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor={`${id}-amount`} className={fieldLabel}>
              {t("Jumlah")}
            </label>
            <div className={fieldBox}>
              <span className="text-sm font-semibold text-muted">Rp</span>
              <input
                id={`${id}-amount`}
                value={grouped(amount)}
                onChange={(e) => setAmount(digits(e.target.value))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                className="bare-input h-14 w-full min-w-0 bg-transparent text-2xl font-semibold tabular-nums placeholder:text-muted/60"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${id}-note`} className={fieldLabel}>
              {t("Catatan")}
            </label>
            <div className={fieldBox}>
              <input
                id={`${id}-note`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                autoComplete="off"
                placeholder={t("Misalnya makan siang di warteg")}
                className={fieldInput}
              />
            </div>

            <div aria-live="polite" className="mt-3 empty:hidden">
              {loading && (
                <div className="rise flex items-center gap-3 rounded-2xl border border-accent/30 bg-accent-soft p-3">
                  <span className="grid h-9 w-9 shrink-0 animate-pulse place-items-center rounded-xl bg-accent-soft text-accent">
                    <StarsIcon width={18} height={18} />
                  </span>
                  <div className="flex-1 space-y-2">
                    <div className="shimmer h-3 w-2/5 rounded-full" />
                    <div className="shimmer h-3 w-4/5 rounded-full" />
                  </div>
                  <span className="sr-only">{t("AI sedang membaca catatanmu")}</span>
                </div>
              )}

              {suggestion && !applied && (
                <div key={suggestion.categoryId} className="rise rounded-2xl border border-accent/30 bg-accent-soft p-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                      <StarsIcon width={18} height={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-accent">{fromAi ? t("Saran AI") : t("Saran kategori")}</p>
                      <p className="text-sm text-ink">
                        {t(suggestion.kind === "INCOME" ? "Terlihat seperti pemasukan" : "Terlihat seperti pengeluaran")} <strong>{t(suggestion.category)}</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={apply}
                    className="btn btn-primary mt-3 w-full gap-2 text-sm"
                    style={{ minHeight: 40 }}
                  >
                    <BoltIcon width={16} height={16} className="text-[#fdd835]" />
                    {t("Pakai saran")}
                  </button>
                </div>
              )}

              {suggestion && applied && (
                <p key="applied" className="rise inline-flex items-center gap-2 rounded-full bg-gain-soft px-3 py-1.5 text-sm font-medium text-gain">
                  <CheckIcon width={16} height={16} />
                  {t("Kategori {category} dipilih", { category: t(suggestion.category) })}
                </p>
              )}
            </div>
          </div>

          <fieldset className="min-w-0">
            <legend className={fieldLabel}>{t("Kategori")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[{ id: "", name: tr("Tanpa kategori") }, ...options].map((c) => (
                <CategoryChip key={c.id || "none"} active={c.id === categoryId} onClick={() => setCategoryId(c.id)}>
                  {t(c.name)}
                </CategoryChip>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${id}-date`} className={fieldLabel}>
              {t("Tanggal")}
            </label>
            <div className={fieldBox}>
              <input
                id={`${id}-date`}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={fieldInput}
              />
            </div>
            <div className="mt-2 flex gap-2">
              {[
                { label: t("Hari ini"), value: today },
                { label: t("Kemarin"), value: yesterday(today) },
              ].map((d) => (
                <QuickChip key={d.label} active={date === d.value} onClick={() => setDate(d.value)}>
                  {d.label}
                </QuickChip>
              ))}
            </div>
          </div>

          <SaveButton disabled={!ready} pending={pending} saved={saved}>
            {t("Simpan transaksi")}
          </SaveButton>
          <p className="sr-only" aria-live="polite">
            {saved ? t("Transaksi tersimpan") : ""}
          </p>
        </form>
      </Collapse>
    </div>
  );
}
