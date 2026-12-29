"use client";

import { useEffect, useId, useState, type ReactNode, type RefObject } from "react";
import { closeOnBackdrop } from "@/components/dialog";
import { useSheetGestures } from "@/components/sheet-gestures";
import { Alert, CloseIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

/** Sedikit lebih lama dari gerakan menutup terpanjang di globals.css. */
const EXIT_MS = 380;

type Props = {
  /** Untuk menutupnya dari dalam: `ref.current?.close()`. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  description?: ReactNode;
  /** Dipanggil setelah gerakan menutupnya selesai, supaya induknya melepas dialog ini. */
  onClosed: () => void;
  children: ReactNode;
};

/**
 * Dialog yang sedang dibuka sebuah halaman, beserta isinya. Pasang `key={sheet.key}` dan `onClosed={sheet.closed}` pada
 * dialognya. Dialog yang ditutup masih terpasang sebentar untuk gerakannya; dengan kunci yang berbeda tiap kali dibuka,
 * dialog berikutnya bisa langsung tampil dan yang lama tidak ikut menutupnya.
 */
export function useSheet<V>(initial: () => V | null = () => null) {
  const [now, setNow] = useState<{ key: number; value: V } | null>(() => {
    const value = initial();
    return value === null ? null : { key: 0, value };
  });
  return {
    key: now?.key,
    value: now?.value ?? null,
    open: (value: V) => setNow((before) => ({ key: (before?.key ?? 0) + 1, value })),
    closed: () => setNow((latest) => (latest?.key === now?.key ? null : latest)),
  };
}

/**
 * Dialog berjudul: lembar yang naik dari bawah di HP, kotak di tengah layar di desktop.
 * Dipasang hanya selama terbuka, jadi isiannya selalu mulai dari awal.
 */
export function Modal({ ref, title, description, onClosed, children }: Props) {
  const t = useT();
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
      // Fokusnya di dialognya, bukan di tombol pertama: judulnya langsung dibacakan, dan keyboard HP tidak muncul sendiri.
      dialog.focus();
    }
    // Lembar di HP digambar dulu di luar layar, dan baru naik setelah frame-nya lancar. Kalau bersamaan, HP yang lambat
    // melewatkan awal gerakannya dan lembarnya terlihat meloncat.
    const opened = performance.now();
    let before = opened;
    let drawn = 0;
    let frame = requestAnimationFrame(function rise(now) {
      drawn += 1;
      if ((drawn > 2 && now - before < 40) || now - opened > 600) {
        dialog.dataset.ready = "";
        return;
      }
      before = now;
      frame = requestAnimationFrame(rise);
    });
    return () => cancelAnimationFrame(frame);
  }, [ref]);
  useSheetGestures(ref);
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      // React meneruskan "close" dari dialog di dalamnya, padahal yang ditutup bukan dialog ini.
      onClose={(e) => e.target === e.currentTarget && setTimeout(onClosed, EXIT_MS)}
      onClick={closeOnBackdrop}
      aria-labelledby={id}
      className="confirm-dialog sheet glass-sheet"
    >
      <div data-sheet-head className="sheet-head flex shrink-0 items-start gap-3 px-5 pt-5 md:px-6 md:pt-6">
        <span aria-hidden="true" className="sheet-grip" />
        <div className="min-w-0 flex-1">
          <h2 id={id} className="wrap-anywhere font-display text-lg font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 text-pretty text-sm text-muted">{description}</p>}
        </div>
        <button
          type="button"
          aria-label={t("Tutup")}
          onClick={() => ref.current?.close()}
          className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft/60 text-muted transition hover:bg-accent-soft hover:text-accent active:scale-90"
        >
          <CloseIcon width={16} height={16} />
        </button>
      </div>
      <div className="sheet-body min-h-0 overflow-y-auto overscroll-contain px-5 pb-5 md:px-6 md:pb-6">{children}</div>
    </dialog>
  );
}

/** Tombol utama dialog beserta pesan gagalnya. Di HP selalu terlihat di dasar lembar, walau isinya panjang. */
export function SheetActions({ error, children }: { error?: string; children: ReactNode }) {
  return (
    <div className="sheet-actions flex flex-col gap-3">
      {error && <Alert tone="error">{error}</Alert>}
      {children}
    </div>
  );
}
