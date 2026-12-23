"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

// Bagian formulir yang dipakai bersama: catat transaksi, tagihan, budget, dan kategori.

export const fieldLabel = "text-xs font-medium text-muted";
/** Kotak di sekeliling kolom isian: sudut, garis, dan cincin fokus yang seragam. */
export const fieldBox =
  "mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15";
export const fieldInput = "bare-input h-12 w-full min-w-0 bg-transparent text-base placeholder:text-muted/60";

/** Ambil angkanya saja dari ketikan pengguna. */
export const digits = (text: string, max = 10) => text.replace(/\D/g, "").slice(0, max);
/** "25000" -> "25.000" */
export const grouped = (value: string) => (value ? Number(value).toLocaleString("id-ID") : "");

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

/** Isi yang membuka dan menutup dengan animasi tinggi. Tombol pembukanya menunjuk `id` lewat aria-controls. */
export function Collapse({ id, open, className = "", children }: { id: string; open: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      id={id}
      inert={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
    >
      <div className={`overflow-hidden ${className}`}>{children}</div>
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
      className={`rounded-full px-3 py-1 text-xs font-medium transition duration-200 active:scale-95 ${
        active ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent"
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
        active ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-muted hover:border-accent hover:text-accent"
      }`}
    >
      {children}
    </button>
  );
}
