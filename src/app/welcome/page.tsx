import type { Metadata } from "next";
import Link from "@/components/link";
import { ChevronIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Selamat datang") };
}

/** Ilustrasi garis buatan sendiri: seseorang melangkah keluar dari pintu, dengan konfeti. */
function CelebrateArt() {
  return (
    <svg
      viewBox="0 0 280 240"
      className="h-auto w-full max-w-72"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M72 214V26h132v188" />
      <path d="M84 214V38h108v176" />
      <circle cx="140" cy="78" r="16" />
      <path d="M126 74c6-12 24-14 30-2" />
      <path d="M134 96c-10 16-10 34-4 50l20 2c6-18 6-36-2-52z" fill="var(--accent)" stroke="none" />
      <path d="M134 104l-30 14-10-18M148 104l26 6 14-24" />
      <path d="M132 146l-18 34-30 8M148 148l8 34 26 20" />
      <path d="M54 216c52 8 118 8 172-2" stroke="var(--accent)" strokeWidth="4" />
      <path d="M226 214v-40M226 196c-10-2-16-8-16-18M226 188c10-2 16-8 16-18" />
      <circle cx="226" cy="166" r="9" fill="var(--secondary)" />
      <g stroke="var(--secondary)" strokeWidth="5">
        <path d="M44 62l6 8M236 52l-6 9M40 140h9M238 112h10M104 14l3 8M180 12l-4 9" />
      </g>
      <g stroke="var(--accent)" strokeWidth="5">
        <path d="M58 104l8-4M222 86l8 5M56 36l7 5M222 26l-5 7" />
      </g>
    </svg>
  );
}

export default async function WelcomePage() {
  const t = await getT();
  const user = await requireUser();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col px-6 py-6">
      <Link href="/pin" aria-label={t("Kembali")} className="-ml-2 grid h-10 w-10 place-items-center rounded-full">
        <ChevronIcon width={22} height={22} className="rotate-180" />
      </Link>
      <div className="mt-2 h-1 rounded-full bg-accent" />

      <div className="flex flex-1 flex-col items-center text-center">
        <div className="mt-8">
          <CelebrateArt />
        </div>
        <h1 className="mt-6 text-balance font-display text-2xl font-semibold">
          {t("Selamat, {name}! Selamat datang di Finara AI", { name: user.name })}</h1>
        <p className="mt-2 text-sm text-muted">{t("Saatnya mencatat pengeluaran dan melihat ke mana uangmu pergi.")}</p>
        <Link href="/dashboard" className="btn btn-primary mt-auto w-full">
          {t("Lanjut")}
        </Link>
      </div>
    </main>
  );
}
