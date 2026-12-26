import type { ReactNode } from "react";
import { BackStep } from "@/components/back";
import { FocusArt } from "@/components/focus-shell";
import Link from "@/components/link";
import { PinArt } from "../verification/art";

type Props = {
  /** Langkah ke berapa dari berapa, dihitung dari 1. Yang hanya satu langkah tidak diberi garis kemajuan. */
  step: number;
  total: number;
  title: string;
  hint: string;
  /** Kosong di langkah pertama. */
  onBack?: () => void;
  /** Tautan di pojok kanan untuk meninggalkan halaman. */
  exit: { href: string; label: string };
  children: ReactNode;
};

/** Satu langkah di layar PIN dan ubah password: tombol kembali, tautan keluar, kemajuan, judul, lalu isinya. */
export function StepFrame({ step, total, title, hint, onBack, exit, children }: Props) {
  return (
    <div className="flex flex-1 flex-col">
      <FocusArt className="max-md:hidden">
        <PinArt />
      </FocusArt>
      <div className="flex items-center justify-between">
        {onBack ? <BackStep onClick={onBack} /> : <span className="h-10" />}
        <Link href={exit.href} className="-m-2 rounded-full p-2 text-sm font-medium text-muted hover:text-ink">
          {exit.label}
        </Link>
      </div>
      {total > 1 && (
        <div className="mt-2 h-1 rounded-full bg-line md:mt-4">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(step / total) * 100}%` }} />
        </div>
      )}

      <h1 className="mt-6 font-display text-2xl font-semibold md:mt-14 md:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-muted md:mt-3 md:text-base">{hint}</p>
      {children}
    </div>
  );
}
