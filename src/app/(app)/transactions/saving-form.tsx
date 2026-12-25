"use client";

import { useId, useState } from "react";
import { AmountField, Field, SaveButton, Segmented } from "@/components/form";
import { Alert, TX_KINDS } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { useT } from "@/lib/i18n/provider";
import type { EntryResult } from "./bill-saving-actions";
import { EntryPanel, useEntry } from "./entry-panel";

/** Catat setoran atau penarikan tabungan. */
export function SavingForm({ balance, startOpen, action }: { balance: number; startOpen: boolean; action: (formData: FormData) => Promise<EntryResult> }) {
  const t = useT();
  const id = useId();
  const [kind, setKind] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const { submit, pending, error, panel } = useEntry(action, {
    startOpen,
    onSaved() {
      setAmount("");
      setNote("");
    },
    link: { href: "/transactions?jenis=tabungan#riwayat", text: t("Lihat tabungan") },
  });

  const withdraw = kind === "withdraw";
  const tooMuch = withdraw && Number(amount) > balance;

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

        <div>
          <AmountField id={`${id}-amount`} label={t("Jumlah")} name="amount" value={amount} onChange={setAmount} />
          {tooMuch && <p className="rise mt-2 text-xs text-over">{t("Penarikan melebihi saldo tabungan.")}</p>}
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
