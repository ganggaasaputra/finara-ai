"use client";

import { useRef, useState } from "react";
import { Modal, useSheet } from "@/components/modal";
import { ChevronIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import { tr, type T } from "@/lib/i18n/translate";

const MONTHS = [tr("Januari"), tr("Februari"), tr("Maret"), tr("April"), tr("Mei"), tr("Juni"), tr("Juli"), tr("Agustus"), tr("September"), tr("Oktober"), tr("November"), tr("Desember")];
const DAYS = [tr("Mg"), tr("Sn"), tr("Sl"), tr("Rb"), tr("Km"), tr("Jm"), tr("Sb")];

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
/** "2001-06-05" -> "5 Juni 2001" */
export const dateLabel = (value: string, t: T) => {
  const [y, m, d] = value.split("-").map(Number);
  return `${d} ${t(MONTHS[m - 1])} ${y}`;
};

/** Pemilih tanggal lahir dengan kalender. Nilai berbentuk YYYY-MM-DD. `errorId` = id pesan salahnya, kalau ada. */
export function DatePicker({ value, onChange, errorId }: { value: string; onChange: (value: string) => void; errorId?: string }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useSheet<true>();
  const thisYear = new Date().getFullYear();
  const [view, setView] = useState({ year: 2000, month: 0 });
  const [picked, setPicked] = useState(value);

  function open() {
    setPicked(value);
    if (value) setView({ year: Number(value.slice(0, 4)), month: Number(value.slice(5, 7)) - 1 });
    sheet.open(true);
  }

  function shift(delta: number) {
    const d = new Date(view.year, view.month + delta, 1);
    if (d.getFullYear() >= 1900 && d.getFullYear() <= thisYear) setView({ year: d.getFullYear(), month: d.getMonth() });
  }

  const offset = new Date(view.year, view.month, 1).getDay();
  const length = new Date(view.year, view.month + 1, 0).getDate();
  const now = new Date();
  const today = iso(now.getFullYear(), now.getMonth(), now.getDate());

  return (
    <>
      <button id="birthDate" type="button" onClick={open} data-invalid={errorId ? true : undefined} aria-describedby={errorId} className={`input flex items-center gap-3 text-left ${value ? "" : "text-muted"}`}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted">
          <rect x="4" y="5" width="16" height="15" rx="3" />
          <path d="M9 3v4M15 3v4M4 10h16" />
        </svg>
        {value ? dateLabel(value, t) : t("Pilih tanggal")}
      </button>

      {sheet.value && (
        <Modal key={sheet.key} ref={dialog} title={t("Pilih tanggal lahir")} onClosed={sheet.closed}>
          <div className="mt-3 flex items-center gap-2">
            <select
              aria-label={t("Bulan")}
              value={view.month}
              onChange={(e) => setView({ ...view, month: Number(e.target.value) })}
              className="rounded-lg bg-transparent py-1 font-semibold"
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i}>
                  {t(m)}
                </option>
              ))}
            </select>
            <select
              aria-label={t("Tahun")}
              value={view.year}
              onChange={(e) => setView({ ...view, year: Number(e.target.value) })}
              className="rounded-lg bg-transparent py-1 font-semibold"
            >
              {Array.from({ length: thisYear - 1899 }, (_, i) => thisYear - i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button type="button" aria-label={t("Bulan sebelumnya")} onClick={() => shift(-1)} className="ml-auto grid h-9 w-9 place-items-center rounded-full">
              <ChevronIcon width={18} height={18} className="rotate-180" />
            </button>
            <button type="button" aria-label={t("Bulan berikutnya")} onClick={() => shift(1)} className="grid h-9 w-9 place-items-center rounded-full">
              <ChevronIcon width={18} height={18} />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 text-center text-sm">
            {DAYS.map((d) => (
              <span key={d} className="pb-2 text-xs font-medium text-muted" aria-hidden="true">
                {t(d)}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length }, (_, i) => {
              const date = iso(view.year, view.month, i + 1);
              return (
                <button
                  key={date}
                  type="button"
                  disabled={date > today}
                  aria-pressed={picked === date}
                  aria-label={dateLabel(date, t)}
                  onClick={() => setPicked(date)}
                  className={`mx-auto grid h-10 w-10 place-items-center rounded-full disabled:opacity-30 ${
                    picked === date ? "glass-accent font-semibold" : "hover:bg-accent-soft"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!picked}
            onClick={() => {
              onChange(picked);
              dialog.current?.close();
            }}
            className="btn btn-primary mt-4 w-full"
          >
            {t("Pilih")}
          </button>
        </Modal>
      )}
    </>
  );
}
