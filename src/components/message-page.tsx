import type { ReactNode } from "react";
import { BackHistory } from "@/components/back";
import { FinaraBrand } from "@/components/finara-logo";
import Link from "@/components/link";

/** Ilustrasi garis buatan sendiri: brankas terbuka berisi tanda peringatan. */
function SafeArt() {
  return (
    <svg
      viewBox="0 0 280 220"
      className="h-auto w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="88" y="34" width="136" height="136" rx="6" fill="var(--surface-solid)" />
      <rect x="102" y="48" width="108" height="108" rx="3" />
      <path d="M88 34L52 52v132l36-14z" fill="var(--surface-solid)" />
      <circle cx="68" cy="112" r="11" />
      <path d="M68 94v36M52 104l32 16M52 120l32-16" />
      <path d="M156 70l34 60h-68z" stroke="none" className="fill-[var(--secondary)] dark:fill-warning-fill" />
      <path d="M156 92v18M156 120v.5" strokeWidth="5" className="stroke-[#2a2a2a] dark:stroke-white" />
      <path d="M104 170v14M208 170v14" />
      <path d="M36 196c14-6 26 2 40-2M222 190c12 4 26-4 34 0" stroke="var(--accent)" strokeWidth="6" />
      <path d="M58 210c48 6 118 6 164-2" stroke="var(--accent)" strokeWidth="3" />
      <path d="M246 62l8-6M248 80h12M40 42l-6-8" stroke="var(--secondary)" strokeWidth="4" />
    </svg>
  );
}

type Props = {
  /** Tulisan kecil di atas judul, misalnya "Error 404". */
  label: string;
  title: string;
  text: string;
  /** Keterangan kecil di bawah tombol, misalnya kode error. */
  note?: string;
  /** Tombol utama. */
  children: ReactNode;
  /** Tombol kedua, hanya di layar lebar; di HP perannya diganti panah kembali. */
  secondary: ReactNode;
};

/** Halaman penuh untuk keadaan tidak biasa: alamat tidak ditemukan atau halaman gagal dimuat. */
export function MessagePage({ label, title, text, note, children, secondary }: Props) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col px-6 py-6 text-center sm:max-w-xl lg:max-w-6xl lg:px-12 lg:py-10 lg:text-left">
      {/* HP: panah kembali. Layar lebar: logo. */}
      <div className="sm:hidden">
        <BackHistory />
      </div>
      <Link href="/dashboard" className="hidden self-center rounded-lg sm:block lg:self-start">
        <FinaraBrand />
      </Link>

      <div className="flex flex-1 flex-col items-center sm:justify-center sm:pb-14 lg:grid lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16 lg:pb-10">
        <div className="mt-4 w-full max-w-72 sm:max-w-80 lg:order-last lg:mt-0 lg:max-w-none">
          <SafeArt />
        </div>
        <div className="flex w-full flex-1 flex-col sm:flex-none">
          <h1 className="mt-8 font-display text-2xl font-semibold sm:text-3xl lg:mt-0 lg:text-5xl lg:font-bold lg:leading-[1.15]">
            <span className="block lg:mb-3 lg:text-xl lg:font-semibold lg:text-accent">{label}</span>
            {title}
          </h1>
          <p className="mt-3 text-balance text-sm text-muted sm:text-base lg:mt-5 lg:text-lg">{text}</p>
          <div className="mt-auto flex flex-col pt-8 sm:mt-0 sm:flex-row sm:justify-center sm:gap-3 lg:justify-start lg:pt-10">
            {children}
            <div className="hidden sm:block">{secondary}</div>
          </div>
          {note && <p className="mt-4 text-xs text-muted">{note}</p>}
        </div>
      </div>
    </main>
  );
}
