"use client";

import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

// Bagian formulir yang dipakai bersama: catat transaksi, tagihan, budget, dan kategori.

export const fieldLabel = "text-xs font-medium text-muted";
const fieldInput = "bare-input h-12 w-full min-w-0 bg-transparent text-base placeholder:text-muted/60";

/** Ambil angkanya saja dari ketikan pengguna. */
export const digits = (text: string, max = 10) => text.replace(/\D/g, "").slice(0, max);
/** "25000" -> "25.000" */
const grouped = (value: string) => (value ? Number(value).toLocaleString("id-ID") : "");

type FieldProps = { label: string; prefix?: string; suffix?: string; ref?: Ref<HTMLInputElement> } & Omit<InputHTMLAttributes<HTMLInputElement>, "prefix">;

/** Satu kolom isian berlabel. Sudut, garis, dan cincin fokusnya seragam di semua formulir. `suffix` = satuan di kanan, misalnya "bulan". */
export function Field({ label, prefix, suffix, className = "", ...input }: FieldProps) {
  return (
    <>
      <label htmlFor={input.id} className={fieldLabel}>
        {label}
      </label>
      <div className="mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
        {prefix && <span className="text-sm font-semibold text-muted">{prefix}</span>}
        <input autoComplete="off" {...input} className={`${fieldInput} ${className}`} />
        {suffix && <span className="text-sm text-muted">{suffix}</span>}
      </div>
    </>
  );
}

type AmountFieldProps = { id: string; label: string; value: string; onChange: (amount: string) => void; name?: string; ref?: Ref<HTMLInputElement>; className?: string };

/** Kolom nominal rupiah: tampil bertitik ("25.000"), nilainya tetap angka saja. `name` mengirimnya bersama formulir. */
export function AmountField({ value, onChange, name, className = "font-semibold tabular-nums", ...field }: AmountFieldProps) {
  return (
    <>
      <Field {...field} prefix="Rp" value={grouped(value)} onChange={(e) => onChange(digits(e.target.value))} inputMode="numeric" placeholder="0" className={className} />
      {name && <input type="hidden" name={name} value={value} />}
    </>
  );
}

export function Spinner() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

function Saving() {
  const t = useT();
  return (
    <>
      <Spinner />
      {t("Menyimpan")}
    </>
  );
}

/** Tombol kirim untuk <form action={...}>. Statusnya dibaca sendiri dari form di atasnya. */
export function SubmitButton({ disabled, className = "", children }: { disabled: boolean; className?: string; children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button className={`btn btn-primary ${className}`} disabled={disabled || pending}>
      {pending ? <Saving /> : children}
    </button>
  );
}

/** Tombol simpan yang berubah hijau sebentar setelah berhasil. */
export function SaveButton({ disabled, pending, saved, children }: { disabled: boolean; pending: boolean; saved: boolean; children: ReactNode }) {
  const t = useT();
  return (
    <button className="btn btn-primary" disabled={disabled || pending} style={saved ? { background: "#2e7d32", borderColor: "#2e7d32" } : undefined}>
      {pending ? (
        <Saving />
      ) : saved ? (
        <span className="rise inline-flex items-center gap-2">
          <CheckIcon width={18} height={18} />
          {t("Tersimpan")}
        </span>
      ) : (
        children
      )}
    </button>
  );
}

type CollapseProps = {
  id: string;
  open: boolean;
  /** id judulnya, bila isinya perlu dikenali sebagai bagian tersendiri oleh pembaca layar. */
  labelledBy?: string;
  className?: string;
  children: ReactNode;
};

/** Isi yang membuka dan menutup dengan animasi tinggi. Tombol pembukanya menunjuk `id` lewat aria-controls. */
export function Collapse({ id, open, labelledBy, className = "", children }: CollapseProps) {
  return (
    <div
      id={id}
      role={labelledBy && "region"}
      aria-labelledby={labelledBy}
      inert={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
    >
      <div className={`overflow-hidden ${className}`}>{children}</div>
    </div>
  );
}

type SwitchProps = { on: boolean; onToggle: () => void; label: string; busy?: boolean; disabled?: boolean };

/** Saklar nyala atau mati. `label` dibacakan oleh pembaca layar. */
export function Switch({ on, onToggle, label, busy, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-busy={busy}
      disabled={disabled}
      onClick={onToggle}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 after:absolute after:-inset-2 active:scale-95 disabled:opacity-40 ${on ? "bg-accent" : "bg-muted/45"}`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-400 ease-(--spring) ${on ? "translate-x-5" : ""}`}
      />
    </button>
  );
}

type SegmentedProps<V extends string> = { label: string; value: V; onChange: (value: V) => void; options: [{ value: V; text: string }, { value: V; text: string }] };

/** Sakelar dua pilihan dengan latar yang bergeser, misalnya Pengeluaran atau Pemasukan. */
export function Segmented<V extends string>({ label, value, onChange, options }: SegmentedProps<V>) {
  return (
    <div role="radiogroup" aria-label={label} className="relative grid grid-cols-2 rounded-full bg-accent-soft p-1">
      <span
        aria-hidden="true"
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full glass-accent transition-transform duration-400 ease-(--glide) ${value === options[1].value ? "translate-x-full" : ""}`}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`relative z-10 rounded-full py-2 text-sm font-semibold transition-colors duration-300 active:scale-95 ${value === o.value ? "text-accent-ink" : "text-accent"}`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

type ChipProps = { active: boolean; onClick: () => void; children: ReactNode };

/** Pintasan kecil di bawah kolom isian, misalnya "Kemarin" atau "12 bulan". */
export function QuickChip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-8 rounded-full px-3 text-xs font-medium transition duration-200 active:scale-95 ${
        active ? "glass-accent" : "bg-accent-soft text-accent"
      }`}
    >
      {children}
    </button>
  );
}

/** Pilihan kategori. */
export function CategoryChip({ active, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition duration-200 active:scale-95 ${
        active ? "border-accent glass-accent" : "border-line bg-surface text-muted hover:border-accent hover:text-accent"
      }`}
    >
      {children}
    </button>
  );
}
