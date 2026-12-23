"use client";

import { useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { ChevronIcon, PlusIcon } from "@/components/ui";
import { formatRupiah, shiftMonth } from "@/lib/dates";
import { monthLabel } from "@/lib/finance/pace";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

type Props = {
  /** Bulan berjalan (YYYY-MM), untuk menghitung bulan cicilan terakhir. */
  month: string;
  /** Tanggal hari ini (1-31, WIB). */
  today: number;
  action: (formData: FormData) => void | Promise<void>;
};

type Mode = "rutin" | "cicilan";

const TENORS = [6, 12, 18, 24, 36, 48];
const digits = (s: string, max = 10) => s.replace(/\D/g, "").slice(0, max);
const grouped = (s: string) => (s ? Number(s).toLocaleString("id-ID") : "");
const label = "text-xs font-medium text-muted";
const box =
  "mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15";
const bare = "bare-input h-12 w-full min-w-0 bg-transparent text-base placeholder:text-muted/60";

const MODES: { id: Mode; title: string; hint: string }[] = [
  { id: "rutin", title: tr("Tagihan rutin"), hint: tr("Datang tiap bulan tanpa akhir, seperti listrik, internet, dan langganan.") },
  { id: "cicilan", title: tr("Cicilan"), hint: tr("Berakhir setelah beberapa bulan, seperti kredit motor atau cicilan HP.") },
];

function Submit({ disabled, cicilan }: { disabled: boolean; cicilan: boolean }) {
  const t = useT();
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary" disabled={disabled || pending}>
      {pending ? (
        <>
          <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {t("Menyimpan")}
        </>
      ) : cicilan ? (
        t("Simpan cicilan")
      ) : (
        t("Simpan tagihan")
      )}
    </button>
  );
}

/** Tambah tagihan: rutin tanpa akhir, atau cicilan bertenor dengan ringkasan total dan bulan terakhir. */
export function AddBillForm({ month, today, action }: Props) {
  const t = useT();
  const locale = useLocale();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("rutin");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [tenor, setTenor] = useState("");
  const [paid, setPaid] = useState("");

  const cicilan = mode === "cicilan";
  const total = Number(tenor);
  const done = Number(paid || 0);
  const perMonth = Number(amount);
  const day = Number(dueDay);
  const tenorOk = total >= 2 && total <= 120 && done < total;
  const ready = name.trim() !== "" && perMonth > 0 && day >= 1 && day <= 31 && (!cicilan || tenorOk);
  const remaining = tenorOk ? total - done : 0;

  return (
    <div className="mt-3 border-t border-line pt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((v) => !v)}
        className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-1 text-left transition active:bg-accent-soft/60"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <PlusIcon width={20} height={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{t("Tambah tagihan atau cicilan")}</span>
          <span className="block truncate text-xs text-muted">{t("Listrik, langganan, kredit motor, dan lainnya")}</span>
        </span>
        <ChevronIcon className={`shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-90" : ""}`} />
      </button>

      <div
        id={`${id}-panel`}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        {/* Ruang 8px di kiri-kanan supaya cincin fokus kolom isian tidak terpotong oleh overflow-hidden. */}
        <div className="-mx-2 overflow-hidden px-2">
          <form action={action} className="flex flex-col gap-4 pb-1 pt-4">
            <div>
              <div role="radiogroup" aria-label={t("Jenis tagihan")} className="relative grid grid-cols-2 rounded-full bg-accent-soft p-1">
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-accent shadow-sm transition-transform duration-300 ease-out ${cicilan ? "translate-x-full" : ""}`}
                />
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={mode === m.id}
                    onClick={() => setMode(m.id)}
                    className={`relative z-10 rounded-full py-2 text-sm font-semibold transition-colors duration-300 active:scale-95 ${mode === m.id ? "text-accent-ink" : "text-accent"}`}
                  >
                    {t(m.title)}
                  </button>
                ))}
              </div>
              <p key={mode} className="rise mt-2 text-xs text-muted">
                {t(MODES.find((m) => m.id === mode)!.hint)}
              </p>
            </div>

            <div>
              <label htmlFor={`${id}-name`} className={label}>
                {t("Nama")}
              </label>
              <div className={box}>
                <input
                  id={`${id}-name`}
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  autoComplete="off"
                  placeholder={cicilan ? t("Misalnya kredit motor") : t("Misalnya listrik")}
                  className={bare}
                />
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-amount`} className={label}>
                {cicilan ? t("Cicilan per bulan") : t("Nominal per bulan")}
              </label>
              <div className={box}>
                <span className="text-sm font-semibold text-muted">Rp</span>
                <input type="hidden" name="amount" value={amount} />
                <input
                  id={`${id}-amount`}
                  value={grouped(amount)}
                  onChange={(e) => setAmount(digits(e.target.value))}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  className={`${bare} font-semibold tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-day`} className={label}>
                {t("Tanggal jatuh tempo tiap bulan")}
              </label>
              <div className={box}>
                <input
                  id={`${id}-day`}
                  name="dueDay"
                  value={dueDay}
                  onChange={(e) => setDueDay(digits(e.target.value, 2))}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t("1 sampai 31")}
                  className={bare}
                />
              </div>
            </div>

            {cicilan && (
              <div className="rise flex flex-col gap-4">
                <div>
                  <label htmlFor={`${id}-tenor`} className={label}>
                    {t("Tenor (jumlah bulan)")}
                  </label>
                  <div className={box}>
                    <input type="hidden" name="totalMonths" value={tenor} />
                    <input
                      id={`${id}-tenor`}
                      value={tenor}
                      onChange={(e) => setTenor(digits(e.target.value, 3))}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder={t("Misalnya 24")}
                      className={bare}
                    />
                    <span className="text-sm text-muted">{t("bulan")}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {TENORS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setTenor(String(n))}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition duration-200 active:scale-95 ${
                          total === n ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent"
                        }`}
                      >
                        {t("{n} bulan", { n })}</button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor={`${id}-paid`} className={label}>
                    {t("Sudah dibayar berapa kali? (opsional)")}
                  </label>
                  <div className={box}>
                    <input type="hidden" name="paidCount" value={paid || "0"} />
                    <input
                      id={`${id}-paid`}
                      value={paid}
                      onChange={(e) => setPaid(digits(e.target.value, 3))}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="0"
                      className={bare}
                    />
                    <span className="text-sm text-muted">{t("kali")}</span>
                  </div>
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

            <Submit disabled={!ready} cicilan={cicilan} />
          </form>
        </div>
      </div>
    </div>
  );
}
