"use client";

import { useId, useState, useTransition, type ComponentType, type FormEvent, type ReactNode, type SVGProps } from "react";
import Link from "@/components/link";
import { Collapse } from "@/components/form";
import { AutoHide } from "@/components/timed-alert";
import { Alert, ChevronIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import type { EntryResult } from "./bill-saving-actions";

type PanelProps = {
  /** Tujuan tautan, misalnya /transactions#manual. */
  id: string;
  title: string;
  hint: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  open: boolean;
  onToggle: () => void;
  /** Pesan setelah tersimpan, tetap terlihat saat panelnya sudah tertutup. */
  message?: ReactNode;
  children: ReactNode;
};

/** Satu baris di kartu catat yang membuka formulirnya: isi manual, tagihan, atau tabungan. */
export function EntryPanel({ id, title, hint, Icon, open, onToggle, message, children }: PanelProps) {
  const panel = useId();
  return (
    <div id={id} className="scroll-mt-24">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={onToggle}
        className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 py-1 text-left transition hover:bg-accent-soft/40 active:bg-accent-soft/60"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <Icon width={22} height={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold md:text-base">{title}</span>
          <span className="block text-pretty text-xs text-muted">{hint}</span>
        </span>
        <ChevronIcon className={`shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-90" : ""}`} />
      </button>
      {/* Ruang 8px di kiri-kanan supaya cincin fokus kolom isian tidak terpotong oleh overflow-hidden. */}
      <Collapse id={panel} open={open} className="-mx-2 px-2">
        {children}
      </Collapse>
      <div aria-live="polite">{message}</div>
    </div>
  );
}

/**
 * Mengirim isian tanpa pindah halaman. Bila gagal, isiannya dibiarkan supaya bisa diperbaiki.
 * Bila berhasil, `onSaved` mengosongkan isian, panelnya menutup, dan pesannya tampil sebentar.
 */
export function useEntry(action: (formData: FormData) => Promise<EntryResult>, { startOpen, onSaved, link }: { startOpen: boolean; onSaved: () => void; link: { href: string; text: string } }) {
  const t = useT();
  const [open, setOpen] = useState(startOpen);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ text: string; at: number } | null>(null);
  const [pending, start] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const formData = new FormData(e.currentTarget);
    setError("");
    setSaved(null);
    start(async () => {
      const result = await attempt(action(formData), t);
      if (result.error) return setError(result.error);
      onSaved();
      setOpen(false);
      setSaved({ text: result.ok ?? "", at: Date.now() });
    });
  }

  const message = saved && (
    <AutoHide key={saved.at} onHide={() => setSaved(null)}>
      <div className="pt-3">
        <Alert tone="success">
          <span>
            {saved.text}{" "}
            <Link href={link.href} className="font-semibold underline underline-offset-2">
              {link.text}
            </Link>
          </span>
        </Alert>
      </div>
    </AutoHide>
  );

  return { submit, pending, error, panel: { open, onToggle: () => setOpen((v) => !v), message } };
}
