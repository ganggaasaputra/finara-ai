"use client";

import { useEffect, useId, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { AmountField, CategoryChip, Field, fieldLabel, QuickChip, SaveButton, Segmented } from "@/components/form";
import { SourcePicker } from "@/components/source-picker";
import { Alert, BoltIcon, CategoryLabel, CheckIcon, PlusIcon, StarsIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { shiftDate } from "@/lib/dates";
import { CASH, type Fund, type Source } from "@/lib/finance/sources";
import { suggestByKeyword, type Kind } from "@/lib/finance/suggest";
import type { Suggestion } from "@/lib/finance/record";
import { EntryPanel } from "./entry-panel";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

type Category = { id: string; name: string; kind: Kind; emoji: string | null };

/** Catatan yang pernah dipakai, misalnya nama penerima, beserta kategori terakhirnya. */
type RecentNote = { note: string; kind: Kind; categoryId: string | null };

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

type Props = {
  categories: Category[];
  recents: RecentNote[];
  sources: Source[];
  /** Tanggal hari ini menurut WIB, format YYYY-MM-DD. */
  today: string;
  action: (formData: FormData) => Promise<{ error?: string }>;
  suggest: (note: string, kind: Kind) => Promise<Suggestion>;
};

/** Form catat manual: jenis, jumlah, catatan dengan saran kategori, kategori, sumber dana, tanggal. */
export function ManualForm({ categories, recents, sources, today, action, suggest }: Props) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [fund, setFund] = useState<Fund>(CASH);
  const [date, setDate] = useState(today);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Saran AI: hasil disimpan per (jenis + catatan), jadi catatan yang sama tidak memanggil AI dua kali.
  const [results, setResults] = useState<Record<string, Suggestion>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const text = note.trim();
  const key = `${kind}:${text.toLowerCase()}`;
  const options = categories.filter((c) => c.kind === kind);

  // Tahap 1: kategori yang dulu dipakai untuk catatan ini, lalu kata kunci. Instan dan gratis.
  const byRule = useMemo(() => {
    const before = recents.find((r) => r.kind === kind && same(r.note, text));
    const hit = suggestByKeyword(text);
    const cat = categories.find((c) => c.id === before?.categoryId) ?? (hit && categories.find((c) => c.kind === hit.kind && same(c.name, hit.category)));
    return cat ? { categoryId: cat.id, category: cat.name, kind: cat.kind } : null;
  }, [text, kind, categories, recents]);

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

  // Menyempit saat pengguna mengetik, dan hilang setelah dipilih.
  const choices = recents.filter((r) => r.kind === kind && !same(r.note, text) && r.note.toLowerCase().includes(text.toLowerCase()));

  function reuse(recent: RecentNote) {
    setNote(recent.note);
    setCategoryId(recent.categoryId ?? "");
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
    fd.set("sourceId", fund.sourceId);
    fd.set("method", fund.method);
    if (categoryId) fd.set("categoryId", categoryId);
    setError("");
    start(async () => {
      const result = await attempt(action(fd), t);
      // Isian dibiarkan, supaya bisa diperbaiki tanpa mengetik ulang.
      if (result.error) return setError(result.error);
      setAmount("");
      setNote("");
      setCategoryId("");
      setSaved(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 2200);
    });
  }

  return (
    <EntryPanel id="manual" title={t("Isi manual")} hint={t("Jumlah, kategori, dan sumber dana")} Icon={PlusIcon} open={open} onToggle={() => setOpen((v) => !v)}>
      <form onSubmit={submit} className="flex flex-col gap-5 pb-1 pt-5">
        <Segmented
          label={t("Jenis")}
          value={kind}
          onChange={chooseKind}
          options={[
            { value: "EXPENSE", text: t("Pengeluaran") },
            { value: "INCOME", text: t("Pemasukan") },
          ]}
        />

        <div>
          <AmountField id={`${id}-amount`} label={t("Jumlah")} value={amount} onChange={setAmount} className="h-14! text-2xl! font-semibold tabular-nums" />
        </div>

        <div>
          <Field id={`${id}-note`} label={t("Catatan")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={t("Makan siang atau Ibu Kos")} />

          {choices.length > 0 && (
            <div role="group" aria-label={t("Terakhir dicatat")} className="mt-3">
              <p aria-hidden="true" className="text-xs text-muted">
                {t("Terakhir dicatat")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {choices.map((r) => (
                  <QuickChip key={r.note} active={false} onClick={() => reuse(r)}>
                    <span className="block max-w-52 truncate">{r.note}</span>
                  </QuickChip>
                ))}
              </div>
            </div>
          )}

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
            {[{ id: "", name: tr("Tanpa kategori"), emoji: null }, ...options].map((c) => (
              <CategoryChip key={c.id || "none"} active={c.id === categoryId} onClick={() => setCategoryId(c.id)}>
                <CategoryLabel name={c.name} emoji={c.emoji}>{t(c.name)}</CategoryLabel>
              </CategoryChip>
            ))}
          </div>
        </fieldset>

        <SourcePicker sources={sources} type={kind} value={fund} onChange={setFund} />

        <div>
          <Field id={`${id}-date`} label={t("Tanggal")} type="date" min="2000-01-01" max="2099-12-31" value={date} onChange={(e) => setDate(e.target.value)} required />
          <div className="mt-2 flex gap-2">
            {[
              { label: t("Hari ini"), value: today },
              { label: t("Kemarin"), value: shiftDate(today, -1) },
            ].map((d) => (
              <QuickChip key={d.label} active={date === d.value} onClick={() => setDate(d.value)}>
                {d.label}
              </QuickChip>
            ))}
          </div>
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        <SaveButton disabled={!ready} pending={pending} saved={saved}>
          {t("Simpan transaksi")}
        </SaveButton>
        <p className="sr-only" aria-live="polite">
          {saved ? t("Transaksi tersimpan") : ""}
        </p>
      </form>
    </EntryPanel>
  );
}
