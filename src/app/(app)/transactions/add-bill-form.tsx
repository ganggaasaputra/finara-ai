"use client";

import { useId, useState } from "react";
import { AmountField, digits, Field, QuickChip, SaveButton, Segmented } from "@/components/form";
import { Alert, TX_KINDS } from "@/components/ui";
import { formatRupiah, shiftMonth } from "@/lib/dates";
import { monthLabel } from "@/lib/finance/pace";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import type { EntryResult } from "./bill-saving-actions";
import { EntryPanel, useEntry } from "./entry-panel";

type Props = {
  /** Bulan berjalan (YYYY-MM), untuk menghitung bulan cicilan terakhir. */
  month: string;
  /** Tanggal hari ini (1-31, WIB). */
  today: number;
  startOpen: boolean;
  action: (formData: FormData) => Promise<EntryResult>;
};

type Mode = "rutin" | "cicilan";

const TENORS = [6, 12, 18, 24, 36, 48];

/** Tambah tagihan: rutin tanpa akhir, atau cicilan bertenor dengan ringkasan total dan bulan terakhir. */
export function AddBillForm({ month, today, startOpen, action }: Props) {
  const t = useT();
  const locale = useLocale();
  const id = useId();
  const [mode, setMode] = useState<Mode>("rutin");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [tenor, setTenor] = useState("");
  const [paid, setPaid] = useState("");

  const { submit, pending, error, panel } = useEntry(action, {
    startOpen,
    onSaved() {
      for (const clear of [setName, setAmount, setDueDay, setTenor, setPaid]) clear("");
    },
    link: { href: "/transactions?jenis=tagihan#riwayat", text: t("Lihat tagihan") },
  });

  const cicilan = mode === "cicilan";
  const total = Number(tenor);
  const done = Number(paid || 0);
  const perMonth = Number(amount);
  const day = Number(dueDay);
  const tenorOk = total >= 2 && total <= 120 && done < total;
  const ready = name.trim() !== "" && perMonth > 0 && day >= 1 && day <= 31 && (!cicilan || tenorOk);
  const remaining = tenorOk ? total - done : 0;

  return (
    <EntryPanel id="tambah-tagihan" title={t("Tambah tagihan atau cicilan")} hint={t("Listrik, langganan, kredit motor")} Icon={TX_KINDS.tagihan.Icon} {...panel}>
      <form onSubmit={submit} className="flex flex-col gap-4 pb-1 pt-4">
        <div>
          <Segmented
            label={t("Jenis tagihan")}
            value={mode}
            onChange={setMode}
            options={[
              { value: "rutin", text: t("Tagihan rutin") },
              { value: "cicilan", text: t("Cicilan") },
            ]}
          />
          <p key={mode} className="rise mt-2 text-xs text-muted">
            {cicilan ? t("Berakhir setelah beberapa bulan, seperti kredit motor atau cicilan HP.") : t("Datang tiap bulan tanpa akhir, seperti listrik, internet, dan langganan.")}
          </p>
        </div>

        <div>
          <Field
            id={`${id}-name`}
            label={t("Nama")}
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder={cicilan ? t("Misalnya kredit motor") : t("Misalnya listrik")}
          />
        </div>

        <div>
          <AmountField id={`${id}-amount`} label={cicilan ? t("Cicilan per bulan") : t("Nominal per bulan")} name="amount" value={amount} onChange={setAmount} />
        </div>

        <div>
          <Field
            id={`${id}-day`}
            label={t("Tanggal jatuh tempo tiap bulan")}
            name="dueDay"
            value={dueDay}
            onChange={(e) => setDueDay(digits(e.target.value, 2))}
            inputMode="numeric"
            placeholder={t("1 sampai 31")}
          />
        </div>

        {cicilan && (
          <div className="rise flex flex-col gap-4">
            <div>
              <Field
                id={`${id}-tenor`}
                label={t("Tenor (jumlah bulan)")}
                name="totalMonths"
                value={tenor}
                onChange={(e) => setTenor(digits(e.target.value, 3))}
                inputMode="numeric"
                placeholder={t("Misalnya 24")}
                suffix={t("bulan")}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {TENORS.map((n) => (
                  <QuickChip key={n} active={total === n} onClick={() => setTenor(String(n))}>
                    {t("{n} bulan", { n })}
                  </QuickChip>
                ))}
              </div>
            </div>

            <div>
              <input type="hidden" name="paidCount" value={paid || "0"} />
              <Field
                id={`${id}-paid`}
                label={t("Sudah dibayar berapa kali? (opsional)")}
                value={paid}
                onChange={(e) => setPaid(digits(e.target.value, 3))}
                inputMode="numeric"
                placeholder="0"
                suffix={t("kali")}
              />
              <p className="mt-2 text-xs text-muted">{t("Isi kalau cicilan ini sudah berjalan sebelum bulan ini.")}</p>
            </div>

            {tenorOk && perMonth > 0 && (
              <div key={`${total}-${done}-${perMonth}`} className="rise rounded-2xl border border-accent/30 bg-accent-soft p-3 text-sm">
                <p className="font-semibold text-accent">{t("Ringkasan cicilan")}</p>
                <p className="mt-1">
                  {total} × {formatRupiah(perMonth)} = <strong>{formatRupiah(total * perMonth)}</strong>
                </p>
                <p className="text-muted">
                  {t("Sisa {months} bulan ({amount}), selesai sekitar {month}.", {
                    months: remaining,
                    amount: formatRupiah(remaining * perMonth),
                    // Jatuh tempo bulan ini sudah lewat: cicilan pertama bulan depan.
                    month: monthLabel(shiftMonth(month, day >= 1 && today > day ? remaining : remaining - 1), INTL_TAG[locale]),
                  })}
                </p>
              </div>
            )}
            {tenor !== "" && !tenorOk && (
              <p className="rise text-xs text-over">
                {done >= total && total >= 2 ? t("Cicilan yang sudah dibayar harus kurang dari tenor.") : t("Tenor harus 2 sampai 120 bulan.")}
              </p>
            )}
          </div>
        )}

        {error && <Alert tone="error">{error}</Alert>}
        <SaveButton disabled={!ready} pending={pending} saved={false}>
          {cicilan ? t("Simpan cicilan") : t("Simpan tagihan")}
        </SaveButton>
        <p className="text-xs text-muted">{t("Setelah disimpan, tagihannya ada di Riwayat, bagian Tagihan. Tandai lunas dari sana setiap bulan.")}</p>
      </form>
    </EntryPanel>
  );
}
