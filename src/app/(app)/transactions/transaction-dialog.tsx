"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { AmountField, CategoryChip, Field, fieldLabel, SaveButton, Segmented } from "@/components/form";
import { Modal, SheetActions } from "@/components/modal";
import { SourcePicker } from "@/components/source-picker";
import { CategoryLabel } from "@/components/ui";
import type { EntryResult } from "@/lib/finance/entry";
import type { Fund, Source } from "@/lib/finance/sources";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

export type Category = { id: string; name: string; kind: "EXPENSE" | "INCOME"; emoji: string | null };
export type Draft = { type: "EXPENSE" | "INCOME"; amount: number; note: string; categoryId: string | null; date: string };

type Props = {
  title: string;
  draft: Draft;
  categories: Category[];
  /** Pembayaran tagihan: nama, jenis, kategori, dan bulannya tetap, karena itu yang menghubungkannya ke tagihannya. */
  bill?: boolean;
  /** Tanpa ini, sumber dananya tidak ditanyakan. */
  fund?: { sources: Source[]; initial: Fund };
  onSave: (draft: Draft, fund: Fund | undefined) => EntryResult | Promise<EntryResult>;
  onClosed: () => void;
};

/** Memperbaiki satu transaksi: yang sudah tercatat, atau hasil bacaan mutasi yang belum disimpan. */
export function TransactionDialog({ title, draft, categories, bill, fund, onSave, onClosed }: Props) {
  const t = useT();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [type, setType] = useState(draft.type);
  const [amount, setAmount] = useState(String(draft.amount));
  const [note, setNote] = useState(draft.note);
  const [categoryId, setCategoryId] = useState(draft.categoryId ?? "");
  const [date, setDate] = useState(draft.date);
  const [paidWith, setPaidWith] = useState(fund?.initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const ready = Number(amount) > 0 && date !== "";
  const month = draft.date.slice(0, 7);

  function chooseType(next: typeof type) {
    setType(next);
    if (categories.find((c) => c.id === categoryId)?.kind !== next) setCategoryId("");
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Dialog sumber dana baru ada di dalam form ini juga.
    e.stopPropagation();
    if (!ready || pending) return;
    setError("");
    start(async () => {
      const result = await onSave({ type, amount: Number(amount), note: note.trim(), categoryId: categoryId || null, date }, paidWith);
      if (result.error) return setError(result.error);
      dialog.current?.close();
    });
  }

  return (
    <Modal ref={dialog} title={title} description={bill ? note : undefined} onClosed={onClosed}>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-5">
        {!bill && (
          <Segmented
            label={t("Jenis")}
            value={type}
            onChange={chooseType}
            options={[
              { value: "EXPENSE", text: t("Pengeluaran") },
              { value: "INCOME", text: t("Pemasukan") },
            ]}
          />
        )}
        <div>
          <AmountField id={`${id}-amount`} label={t("Jumlah")} value={amount} onChange={setAmount} />
        </div>
        {!bill && (
          <>
            <div>
              <Field id={`${id}-note`} label={t("Catatan")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={t("Makan siang atau Ibu Kos")} />
            </div>
            <fieldset className="min-w-0">
              <legend className={fieldLabel}>{t("Kategori")}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[{ id: "", name: tr("Tanpa kategori"), emoji: null }, ...categories.filter((c) => c.kind === type)].map((c) => (
                  <CategoryChip key={c.id || "none"} active={c.id === categoryId} onClick={() => setCategoryId(c.id)}>
                    <CategoryLabel name={c.name} emoji={c.emoji}>
                      {t(c.name)}
                    </CategoryLabel>
                  </CategoryChip>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {fund && paidWith && <SourcePicker sources={fund.sources} type={type} value={paidWith} onChange={setPaidWith} />}
        <div>
          <Field
            id={`${id}-date`}
            label={t("Tanggal")}
            type="date"
            min={bill ? `${month}-01` : "2000-01-01"}
            max={bill ? lastDay(month) : "2099-12-31"}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <SheetActions error={error}>
          <SaveButton disabled={!ready} pending={pending} saved={false}>
            {t("Simpan")}
          </SaveButton>
        </SheetActions>
      </form>
    </Modal>
  );
}

const lastDay = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
