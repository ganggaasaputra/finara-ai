"use client";

import { useId, useState, useTransition } from "react";
import { Collapse, Spinner } from "@/components/form";
import { useSheet } from "@/components/modal";
import { SourcePicker } from "@/components/source-picker";
import { TxLines } from "@/components/tx-lines";
import { Alert, CategoryIcon, ChevronIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import { rangeLabel } from "@/lib/finance/date-label";
import { CASH, type Fund, type Source } from "@/lib/finance/sources";
import type { StatementData, StatementRow } from "@/lib/finance/statement";
import { MAX_STATEMENT_ROWS } from "@/lib/finance/statement-file";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { DayGroups } from "../day-groups";
import { TransactionDialog, type Category } from "../transaction-dialog";
import { saveMutation } from "./actions";

type Row = StatementRow & { id: string; on: boolean };
type Props = { data: StatementData; categories: Category[]; sources: Source[]; today: string; onRestart: () => void };

const newestFirst = (a: Row, b: Row) => b.date.localeCompare(a.date);

/** Hasil bacaan mutasi. Yang baru sudah tercentang; yang sudah tercatat dan pindahan dana sendiri disisihkan di bawah. */
export function StatementReview({ data, categories, sources, today, onRestart }: Props) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const id = useId();
  const [rows, setRows] = useState<Row[]>(() => data.rows.map((r, i) => ({ ...r, id: String(i), on: !r.skip })));
  const [fund, setFund] = useState<Fund>({ ...CASH, sourceId: data.sourceId });
  const sheet = useSheet<Row>();
  const editing = sheet.value;
  const [showSkipped, setShowSkipped] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const fresh = rows.filter((r) => !r.skip).sort(newestFirst);
  const skipped = rows.filter((r) => r.skip).sort(newestFirst);
  const chosen = rows.filter((r) => r.on);
  const total = (type: Row["type"]) => chosen.reduce((sum, r) => sum + (r.type === type ? r.amount : 0), 0);
  const dates = rows.map((r) => r.date).sort();
  const change = (row: Row, next: Partial<Row>) => setRows((now) => now.map((r) => (r.id === row.id ? { ...r, ...next } : r)));

  function save() {
    if (pending || chosen.length === 0) return;
    setError("");
    start(async () => {
      const result = await attempt(
        saveMutation({
          id: data.id,
          sourceId: fund.sourceId,
          rows: chosen.map(({ date, type, amount, note, categoryId, method, bill }) => ({ date, type, amount, note, categoryId, method, billId: bill?.id ?? null })),
        }),
        t,
      );
      if (result?.error) setError(result.error);
    });
  }

  const line = (row: Row) => {
    const category = categories.find((c) => c.id === row.categoryId);
    const name = category?.name ?? "Tanpa kategori";
    const title = row.note || t(name);
    const reason = row.bill ? t("Melunasi {name}", { name: row.bill.name }) : row.skip === "recorded" ? t("Sudah tercatat") : row.skip === "own" ? t("Pindah dana sendiri") : null;
    return (
      <>
        <label className="relative z-1 -m-2 grid shrink-0 cursor-pointer place-items-center p-2">
          <input
            type="checkbox"
            checked={row.on}
            onChange={(e) => change(row, { on: e.target.checked })}
            aria-label={t("Simpan {title}, {amount}", { title, amount: formatRupiah(row.amount) })}
            className="h-5 w-5 cursor-pointer accent-accent"
          />
        </label>
        <div className={`relative flex min-w-0 flex-1 items-center gap-3 transition-opacity ${row.on ? "" : "opacity-50"}`}>
          <button
            type="button"
            onClick={() => sheet.open(row)}
            aria-label={t("Ubah {title}", { title })}
            className="absolute -inset-x-2 -inset-y-2 rounded-2xl transition hover:bg-accent-soft/40 active:bg-accent-soft/60"
          />
          <CategoryIcon name={name} emoji={category?.emoji} />
          <TxLines title={title} amount={row.amount} income={row.type === "INCOME"} detail={t(name)} fund={reason && <span className="font-medium text-accent">{reason}</span>} />
        </div>
      </>
    );
  };

  const list = { today, t, tag };
  const saveButton = (
    <button type="button" onClick={save} disabled={pending || chosen.length === 0} className="btn btn-primary w-full">
      {pending && <Spinner />}
      {chosen.length === 0 ? t("Belum ada yang dipilih") : t("Simpan {count} transaksi", { count: chosen.length })}
    </button>
  );

  return (
    // HP: ringkasan, daftar, lalu tombol simpan yang selalu terlihat. Layar lebar: daftarnya di kiri, ringkasannya menetap di kanan.
    <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
      <section className="card rise flex flex-col gap-5 p-5 md:sticky md:top-24 md:col-start-2 md:p-6">
        <div>
          <h2 className="text-balance font-display text-lg font-semibold">{fresh.length > 0 ? t("{count} transaksi baru ditemukan", { count: fresh.length }) : t("Semua transaksi ini sudah tercatat")}</h2>
          <p className="mt-0.5 text-sm text-muted">{rangeLabel(dates[0], dates[dates.length - 1], tag)}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted">{t("Pemasukan")}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-gain">{formatRupiah(total("INCOME"))}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">{t("Pengeluaran")}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-over">{formatRupiah(total("EXPENSE"))}</dd>
          </div>
        </dl>
        <SourcePicker legend={t("Mutasi dari")} sources={sources} type="EXPENSE" value={fund} onChange={setFund} />
        {data.more && <Alert tone="info">{t("Baru {count} transaksi pertama yang dibaca. Unggah sisanya setelah ini.", { count: MAX_STATEMENT_ROWS })}</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-col gap-2 max-md:hidden">
          {saveButton}
          <button type="button" onClick={onRestart} disabled={pending} className="btn btn-quiet">
            {t("Unggah ulang")}
          </button>
        </div>
      </section>

      <div className="min-w-0 md:col-start-1 md:row-start-1">
        <div className="-mt-4">
          <DayGroups items={fresh} {...list}>
            {line}
          </DayGroups>
        </div>
        {skipped.length > 0 && (
          <section className="mt-5">
            <button
              type="button"
              aria-expanded={showSkipped}
              aria-controls={`${id}-skipped`}
              onClick={() => setShowSkipped((v) => !v)}
              className="flex w-full items-center gap-2 px-1 py-2 text-left text-sm font-bold text-muted transition hover:text-accent"
            >
              <span className="flex-1">{t("{count} dilewati", { count: skipped.length })}</span>
              <ChevronIcon width={16} height={16} className={`transition-transform duration-300 ${showSkipped ? "rotate-90" : ""}`} />
            </button>
            <Collapse id={`${id}-skipped`} open={showSkipped} className="-mx-2 px-2 pb-2">
              <DayGroups items={skipped} {...list}>
                {line}
              </DayGroups>
            </Collapse>
          </section>
        )}
      </div>

      <div className="flex flex-col items-center gap-1 md:hidden">
        <button type="button" onClick={onRestart} disabled={pending} className="rounded-full px-4 py-2 text-sm font-medium text-accent">
          {t("Unggah ulang")}
        </button>
      </div>
      <div className="sticky bottom-28 z-5 md:hidden">{saveButton}</div>

      {editing && (
        <TransactionDialog
          key={sheet.key}
          title={t("Ubah transaksi")}
          draft={editing}
          categories={categories}
          onSave={(draft) => {
            // Yang diperbaiki berarti memang ingin dicatat. Jenis atau nominal lain bukan lagi pembayaran tagihannya.
            const same = draft.type === editing.type && draft.amount === editing.amount && draft.date === editing.date;
            change(editing, { ...draft, on: true, bill: same ? editing.bill : null });
            return {};
          }}
          onClosed={sheet.closed}
        />
      )}
    </div>
  );
}
