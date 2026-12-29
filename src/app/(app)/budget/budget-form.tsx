"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { AmountField, CategoryChip, fieldLabel, QuickChip, SaveButton } from "@/components/form";
import { Modal, SheetActions } from "@/components/modal";
import { CategoryLabel } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import { useT } from "@/lib/i18n/provider";
import { deleteBudget, setBudget } from "./actions";
import type { BudgetRow } from "./budget-board";

const QUICK = [500_000, 1_000_000, 2_000_000];
/** Batas dibulatkan supaya mudah diingat. */
const round = (n: number) => Math.max(10_000, Math.round(n / 10_000) * 10_000);

type Props = {
  /** Kategori yang diatur. Tanpa ini, pengguna memilihnya dulu dari `choices`. */
  row?: BudgetRow;
  choices: BudgetRow[];
  onSaved: (message: string) => void;
  onClosed: () => void;
};

/** Dialog pasang, ubah, atau hapus budget satu kategori. Rata-rata belanjanya jadi pilihan cepat, supaya batasnya masuk akal. */
export function BudgetForm({ row, choices, onSaved, onClosed }: Props) {
  const t = useT();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(row ?? choices[0]);
  const [amount, setAmount] = useState(row ? String(row.limit ?? (row.average ? round(row.average) : "")) : "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const ready = Boolean(picked) && Number(amount) > 0;
  const average = picked?.average ? round(picked.average) : 0;
  const suggestions = average
    ? [
        { text: t("Rata-rata"), amount: average },
        { text: t("Hemat 10%"), amount: round(average * 0.9) },
      ]
    : QUICK.map((n) => ({ text: "", amount: n }));

  function run(action: Promise<{ ok?: string; error?: string }>) {
    setError("");
    start(async () => {
      const result = await attempt(action, t);
      if (result.error) return setError(result.error);
      onSaved(result.ok ?? "");
      dialog.current?.close();
    });
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ready && !pending) run(setBudget(picked.id, Number(amount)));
  }

  return (
    <Modal ref={dialog} title={row ? t(row.name) : t("Budget baru")} description={t("Berlaku tiap bulan sampai kamu ubah atau hapus.")} onClosed={onClosed}>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        {!row && (
          <fieldset className="min-w-0">
            <legend className={fieldLabel}>{t("Kategori")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {choices.map((c) => (
                <CategoryChip key={c.id} active={c.id === picked?.id} onClick={() => setPicked(c)}>
                  <CategoryLabel name={c.name} emoji={c.emoji}>{t(c.name)}</CategoryLabel>
                </CategoryChip>
              ))}
            </div>
          </fieldset>
        )}
        <div>
          <AmountField id={`${id}-limit`} label={t("Batas per bulan")} value={amount} onChange={setAmount} />
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <QuickChip key={s.text || s.amount} active={Number(amount) === s.amount} onClick={() => setAmount(String(s.amount))}>
                {s.text && `${s.text}: `}
                {formatRupiah(s.amount)}
              </QuickChip>
            ))}
          </div>
        </div>
        <SheetActions error={error}>
          <SaveButton disabled={!ready} pending={pending} saved={false}>
            {t("Simpan budget")}
          </SaveButton>
        </SheetActions>
        {row?.limit != null && (
          <ConfirmDelete
            onConfirm={() => run(deleteBudget(row.id))}
            disabled={pending}
            label={t("Hapus budget {category}", { category: t(row.name) })}
            title={t("Hapus budget?")}
            description={t("Budget {category} berhenti mulai bulan ini. Catatan pengeluaranmu tetap ada.", { category: t(row.name) })}
            className="-mt-1 self-center rounded-full px-4 py-2 text-sm font-medium text-over transition hover:bg-over-soft active:scale-95 disabled:opacity-50"
          >
            {t("Hapus budget")}
          </ConfirmDelete>
        )}
      </form>
    </Modal>
  );
}
