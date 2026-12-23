import type { Metadata } from "next";
import Link from "@/components/link";
import { BackHistory } from "@/components/back";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Halaman tidak ditemukan") };
}

/** Ilustrasi garis buatan sendiri: brankas terbuka berisi tanda peringatan. */
function SafeArt() {
  return (
    <svg
      viewBox="0 0 280 220"
      className="h-auto w-full max-w-72"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="88" y="34" width="136" height="136" rx="6" fill="var(--paper)" />
      <rect x="102" y="48" width="108" height="108" rx="3" />
      <path d="M88 34L52 52v132l36-14z" fill="var(--paper)" />
      <circle cx="68" cy="112" r="11" />
      <path d="M68 94v36M52 104l32 16M52 120l32-16" />
      <path d="M156 70l34 60h-68z" stroke="none" className="fill-[var(--secondary)] dark:fill-[#fb8a00]" />
      <path d="M156 92v18M156 120v.5" strokeWidth="5" className="stroke-[#2a2a2a] dark:stroke-white" />
      <path d="M104 170v14M208 170v14" />
      <path d="M36 196c14-6 26 2 40-2M222 190c12 4 26-4 34 0" stroke="var(--accent)" strokeWidth="6" />
      <path d="M58 210c48 6 118 6 164-2" stroke="var(--accent)" strokeWidth="3" />
      <path d="M246 62l8-6M248 80h12M40 42l-6-8" stroke="var(--secondary)" strokeWidth="4" />
    </svg>
  );
}

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col items-center px-6 py-6 text-center">
      <BackHistory />
      <div className="mt-4">
        <SafeArt />
      </div>
      <h1 className="mt-8 font-display text-2xl font-semibold">
        {t("Error 404")}
        <br />
        {t("Halaman tidak ditemukan")}
      </h1>
      <p className="mt-3 text-sm text-muted">{t("Halaman yang kamu cari tidak ada atau sudah dipindahkan.")}</p>
      <Link href="/dashboard" className="btn btn-primary mt-auto w-full">
        {t("Kembali ke Beranda")}
      </Link>
    </main>
  );
}
