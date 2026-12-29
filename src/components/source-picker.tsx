"use client";

import { useId, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import { addSource } from "@/app/(app)/sources/actions";
import { Collapse, digits, Field, fieldLabel, Spinner } from "@/components/form";
import { Modal, SheetActions, useSheet } from "@/components/modal";
import { SourceAvatar } from "@/components/source";
import { PlusIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import {
  brandOf,
  brandsOf,
  CASH,
  KIND_LABEL,
  METHOD_LABEL,
  methodsOf,
  SOURCE_KINDS,
  SOURCE_NAME_MAX,
  usualMethod,
  type Fund,
  type Source,
  type SourceKind,
} from "@/lib/finance/sources";
import { useT } from "@/lib/i18n/provider";

type TxType = "EXPENSE" | "INCOME";

/** Pilihan berjajar, satu yang aktif. */
function Segments<V extends string>({ label, options, value, onChange }: { label: string; options: { value: V; label: string }[]; value: V; onChange: (value: V) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-2xl bg-paper p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-10 flex-auto whitespace-nowrap rounded-xl px-1.5 text-[0.8125rem] font-semibold leading-tight transition min-[400px]:px-2 min-[400px]:text-sm active:scale-95 ${o.value === value ? "glass-accent" : "text-muted"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Dialog tambah bank, dompet digital, atau kartu. Dipasang hanya selama terbuka.
 * Sengaja bukan <form>, karena dialog ini bisa berada di dalam form catat transaksi.
 */
export function AddSourceDialog({ onClose, onAdded }: { onClose: () => void; onAdded?: (source: Source) => void }) {
  const t = useT();
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<SourceKind>("bank");
  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [last4, setLast4] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  // Nama ikut merek yang dipilih, selama belum diubah sendiri.
  const untouched = name === (brandOf(brand)?.label ?? "");
  const ready = name.trim().length >= 2 && (kind !== "card" || last4.length === 4);

  function chooseBrand(next: string) {
    setBrand(next);
    if (untouched) setName(brandOf(next)?.label ?? "");
  }

  function chooseKind(next: SourceKind) {
    if (next === kind) return;
    setKind(next);
    setError("");
    chooseBrand("");
  }

  function save() {
    if (!ready || pending) return;
    setError("");
    start(async () => {
      const result = await attempt(addSource({ kind, brand: brand || null, name, last4: kind === "card" ? last4 : null }), t);
      if (result.error !== undefined) return setError(result.error);
      onAdded?.(result.source);
      ref.current?.close();
    });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== "Enter") return;
    // Tanpa ini, Enter mengirim form transaksi yang ada di luar dialog.
    e.preventDefault();
    save();
  }

  return (
    <Modal
      ref={ref}
      title={t("Tambah sumber dana")}
      description={t("Hanya nama untuk catatanmu. Tidak tersambung ke rekening, jadi tidak perlu PIN atau kode verifikasi.")}
      onClosed={onClose}
    >
      <div className="mt-4 flex flex-col gap-4">
        <Segments label={t("Jenis")} options={SOURCE_KINDS.map((k) => ({ value: k, label: t(KIND_LABEL[k]) }))} value={kind} onChange={chooseKind} />

        <div role="group" aria-label={t(KIND_LABEL[kind])} className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
          {[...brandsOf(kind), { id: "", label: t("Lainnya") }].map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={brand === b.id}
              onClick={() => chooseBrand(b.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 text-xs font-medium transition active:scale-95 ${
                brand === b.id ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-accent"
              }`}
            >
              <SourceAvatar kind={kind} brand={b.id} size={34} />
              <span className="w-full truncate text-center">{b.label}</span>
            </button>
          ))}
        </div>

        <div>
          <Field
            id={`${id}-name`}
            label={t("Nama")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={SOURCE_NAME_MAX}
            placeholder={kind === "bank" ? t("Misalnya BCA Gaji") : kind === "ewallet" ? t("Misalnya GoPay") : t("Misalnya Kartu belanja")}
          />
        </div>

        {kind === "card" && (
          <div>
            <Field
              id={`${id}-last4`}
              label={t("4 angka terakhir kartu")}
              value={last4}
              onChange={(e) => setLast4(digits(e.target.value, 4))}
              onKeyDown={onKeyDown}
              inputMode="numeric"
              placeholder="1234"
              aria-describedby={`${id}-hint`}
              className="tabular-nums"
            />
            <p id={`${id}-hint`} className="mt-2 text-xs text-muted">
              {t("Jangan isi nomor lengkap, masa berlaku, atau CVC.")}
            </p>
          </div>
        )}

        <SheetActions error={error}>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-quiet flex-auto" onClick={() => ref.current?.close()}>
              {t("Batal")}
            </button>
            <button type="button" className="btn btn-primary flex-[3_1_auto]" disabled={!ready || pending} onClick={save}>
              {pending && <Spinner />}
              {pending ? t("Menyimpan") : t("Tambah")}
            </button>
          </div>
        </SheetActions>
      </div>
    </Modal>
  );
}

type PickerProps = {
  sources: Source[];
  type: TxType;
  value: Fund;
  onChange: (fund: Fund) => void;
  /** Judul lain, untuk mutasi yang semua barisnya dari satu rekening: tanpa pilihan tunai dan cara bayar, dan boleh dikosongkan. */
  legend?: string;
};

/** Pilihan sumber dana di form: tunai, sumber yang tersimpan, dan tombol untuk menambah yang baru. */
export function SourcePicker({ sources, type, value, onChange, legend }: PickerProps) {
  const t = useT();
  const id = useId();
  const [added, setAdded] = useState<Source[]>([]);
  const [adding, setAdding] = useState(false);
  // Yang baru ditambahkan langsung bisa dipilih, tanpa menunggu data halamannya diperbarui.
  const list = [...sources, ...added.filter((a) => !sources.some((s) => s.id === a.id))];
  const selected = list.find((s) => s.id === value.sourceId);
  const methods = selected && !legend ? methodsOf(selected.kind) : [];
  const via = methods.length > 1;

  const choose = (s: Source) => onChange(legend && s.id === value.sourceId ? CASH : { sourceId: s.id, method: usualMethod(s.kind, type) });
  const chip = (active: boolean) =>
    `flex min-h-10 max-w-full items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-sm font-medium transition duration-200 active:scale-95 ${
      active ? "border-accent bg-accent-soft text-accent ring-1 ring-accent" : "border-line bg-surface text-muted hover:border-accent hover:text-accent"
    }`;

  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabel}>{legend ?? (type === "INCOME" ? t("Masuk ke") : t("Dibayar dengan"))}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {!legend && (
          <button type="button" aria-pressed={value.sourceId === ""} onClick={() => onChange(CASH)} className={chip(value.sourceId === "")}>
            <SourceAvatar kind="cash" size={28} />
            {t(METHOD_LABEL.cash)}
          </button>
        )}
        {list.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === value.sourceId} onClick={() => choose(s)} className={chip(s.id === value.sourceId)}>
            <SourceAvatar kind={s.kind} brand={s.brand} size={28} />
            <span className="truncate">{s.name}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-line px-3.5 text-sm font-medium text-accent transition hover:border-accent active:scale-95"
        >
          <PlusIcon width={16} height={16} />
          {list.length > 0 ? t("Tambah") : t("Bank atau dompet digital")}
        </button>
      </div>

      <Collapse id={`${id}-via`} open={via}>
        <div className="pt-3">
          <p className={`${fieldLabel} mb-2`}>{t("Lewat")}</p>
          <Segments
            label={t("Lewat")}
            options={(via ? methods : methodsOf("bank")).map((m) => ({ value: m, label: t(METHOD_LABEL[m]) }))}
            value={value.method}
            onChange={(method) => onChange({ ...value, method })}
          />
        </div>
      </Collapse>

      {adding && (
        <AddSourceDialog
          onClose={() => setAdding(false)}
          onAdded={(s) => {
            setAdded((prev) => [...prev, s]);
            choose(s);
          }}
        />
      )}
    </fieldset>
  );
}

/** Tombol yang menanyakan sumber dananya dulu, lalu menjalankan `action`. Dipakai saat membayar tagihan dan di riwayat. */
export function FundDialog({
  title,
  description,
  confirmText,
  type,
  sources,
  initial,
  action,
  fields,
  className,
  style,
  label,
  children,
}: {
  title: string;
  description?: string;
  confirmText: string;
  type: TxType;
  sources: Source[];
  initial?: Fund;
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  className?: string;
  style?: React.CSSProperties;
  /** Teks pembaca layar untuk tombolnya. */
  label: string;
  children: ReactNode;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [fund, setFund] = useState<Fund>(CASH);
  // Isinya baru dibuat saat dibuka, karena satu halaman riwayat bisa punya seratus tombol ini.
  const sheet = useSheet<true>();
  // Sumbernya sudah dihapus: tidak ada yang terpilih, dan baru bisa disimpan setelah memilih yang lain.
  const removed = initial?.sourceId && !sources.some((s) => s.id === initial.sourceId) ? initial.sourceId : null;

  function show() {
    setFund(initial ?? CASH);
    sheet.open(true);
  }

  return (
    <>
      <button type="button" aria-label={label} aria-haspopup="dialog" onClick={show} className={className} style={style}>
        {children}
      </button>
      {sheet.value && (
        <Modal key={sheet.key} ref={ref} title={title} description={description} onClosed={sheet.closed}>
          <form action={action} onSubmit={() => ref.current?.close()} className="mt-4 flex flex-col gap-5">
            {Object.entries({ ...fields, ...fund }).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <SourcePicker sources={sources} type={type} value={fund} onChange={setFund} />
            <SheetActions>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-quiet flex-auto" onClick={() => ref.current?.close()}>
                  {t("Batal")}
                </button>
                <button disabled={fund.sourceId === removed} className="btn btn-primary flex-[3_1_auto]">
                  {confirmText}
                </button>
              </div>
            </SheetActions>
          </form>
        </Modal>
      )}
    </>
  );
}
