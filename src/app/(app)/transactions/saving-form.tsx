"use client";

import { useId, useState } from "react";
import { AmountField, CategoryChip, Field, fieldLabel, SaveButton, Segmented } from "@/components/form";
import { Alert, TX_KINDS } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { useT } from "@/lib/i18n/provider";
import type { EntryResult } from "@/lib/finance/entry";
import { EntryPanel, useEntry } from "./entry-panel";

type Props = {
  /** Saldo seluruhnya, dan bagian yang belum ditujukan ke target mana pun. */
  balance: number;
  general: number;
  goals: { id: string; name: string; saved: number }[];
  startOpen: boolean;
  action: (formData: FormData) => Promise<EntryResult>;
};

/** Catat setoran atau penarikan tabungan, untuk tabungan umum atau langsung ke sebuah target. */
export function SavingForm({ balance, general, goals, startOpen, action }: Props) {
  const t = useT();
  const id = useId();
  const [kind, setKind] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [goalId, setGoalId] = useState("");
  const { submit, pending, error, panel } = useEntry(action, {
    startOpen,
    onSaved() {
      setAmount("");
      setNote("");
    },
    link: { href: "/transactions?jenis=tabungan#riwayat", text: t("Lihat tabungan") },
  });

  const withdraw = kind === "withdraw";
  // Target yang baru saja diselesaikan di halaman lain tidak lagi ada di daftar.
  const goal = goals.find((g) => g.id === goalId);
  const available = goal ? goal.saved : general;
  const tooMuch = withdraw && Number(amount) > available;

  return (
    <EntryPanel id="tabungan" title={t("Setor atau tarik tabungan")} hint={t("Saldo {amount}", { amount: formatRupiah(balance) })} Icon={TX_KINDS.tabungan.Icon} {...panel}>
      <form onSubmit={submit} className="flex flex-col gap-4 pb-1 pt-4">
        <input type="hidden" name="kind" value={kind} />
        <Segmented
          label={t("Jenis")}
          value={kind}
          onChange={setKind}
          options={[
            { value: "deposit", text: t("Setor") },
            { value: "withdraw", text: t("Tarik") },
          ]}
        />

        {goals.length > 0 && (
          <fieldset className="min-w-0">
            <legend className={fieldLabel}>{withdraw ? t("Diambil dari") : t("Untuk")}</legend>
            <input type="hidden" name="goalId" value={goal?.id ?? ""} />
            <div className="mt-2 flex flex-wrap gap-2">
              {[{ id: "", name: t("Tabungan umum") }, ...goals].map((g) => (
                <CategoryChip key={g.id || "general"} active={g.id === (goal?.id ?? "")} onClick={() => setGoalId(g.id)}>
                  <span className="block max-w-52 truncate">{g.name}</span>
                </CategoryChip>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <AmountField id={`${id}-amount`} label={t("Jumlah")} name="amount" value={amount} onChange={setAmount} />
          {tooMuch && <p className="rise mt-2 text-xs text-over">{t("Yang bisa ditarik {amount}.", { amount: formatRupiah(available) })}</p>}
        </div>

        <div>
          <Field id={`${id}-note`} label={t("Catatan")} name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder={t("Misalnya dana darurat")} />
        </div>

        {error && <Alert tone="error">{error}</Alert>}
        <SaveButton disabled={!(Number(amount) > 0) || tooMuch} pending={pending} saved={false}>
          {withdraw ? t("Simpan penarikan") : t("Simpan setoran")}
        </SaveButton>
        <p className="text-xs text-muted">{t("Hanya catatan. Setoran dan penarikan tidak mengubah sisa bulan ini.")}</p>
      </form>
    </EntryPanel>
  );
}
