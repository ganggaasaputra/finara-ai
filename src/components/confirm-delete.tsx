"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { closeOnBackdrop } from "@/components/dialog";
import { TrashIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

type Props = {
  /** Teks pembaca layar untuk tombol pemicu. */
  label: string;
  title: string;
  description: string;
  /** Isi tombol pemicu, misalnya × atau tulisan Hapus. */
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  confirmText?: string;
} & (
  | { action: (formData: FormData) => void | Promise<void>; fields: Record<string, string>; onConfirm?: never }
  | { onConfirm: () => void; action?: never; fields?: never }
);

/**
 * Tombol hapus dengan kotak konfirmasi. Penghapusan baru jalan setelah "Hapus" ditekan di kotak itu.
 * Fokus awal ada di "Batal", jadi Enter yang tidak sengaja tidak langsung menghapus.
 */
export function ConfirmDelete({ label, title, description, children, className, disabled, confirmText, ...rest }: Props) {
  const t = useT();
  const confirmLabel = confirmText ?? t("Hapus");
  const ref = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      cancel.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const danger = { background: "#d32f2f", color: "#fff" };

  return (
    <>
      <button type="button" aria-label={label} disabled={disabled} onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={closeOnBackdrop}
        aria-labelledby={titleId}
        className="confirm-dialog m-auto w-[min(92vw,22rem)] rounded-[28px] glass-sheet p-6 text-center"
      >
        <span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-over-soft text-over">
          <TrashIcon width={26} height={26} />
        </span>
        <h2 id={titleId} className="mt-4 font-display text-xl font-semibold">
          {title}
        </h2>
        <p className="mt-2 text-sm text-muted">{description}</p>

        <div className="mt-6 flex flex-col gap-2">
          {rest.action ? (
            <form action={rest.action} onSubmit={() => setOpen(false)} className="contents">
              {Object.entries(rest.fields).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <button className="btn" style={danger}>
                {confirmLabel}
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="btn"
              style={danger}
              onClick={() => {
                setOpen(false);
                rest.onConfirm();
              }}
            >
              {confirmLabel}
            </button>
          )}
          <button ref={cancel} type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>
            {t("Batal")}
          </button>
        </div>
      </dialog>
    </>
  );
}
