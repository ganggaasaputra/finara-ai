import type { Metadata } from "next";
import Link from "@/components/link";
import { ChevronIcon } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Privasi data") };
}

const SECTIONS = [
  {
    title: tr("Yang disimpan"),
    items: [
      tr("Email akun dan data diri yang kamu isi"),
      tr("Transaksi, budget, dan riwayat chat"),
      tr("Nama, jenis, dan 4 angka terakhir kartu"),
      tr("Foto profil berukuran kecil"),
      tr("PIN dalam bentuk hash, bukan angka aslinya"),
    ],
  },
  {
    title: tr("Yang tidak disimpan"),
    items: [tr("Foto struk"), tr("Foto kartu identitas dan selfie"), tr("Nomor kartu lengkap, masa berlaku, dan CVC")],
  },
  {
    title: tr("Yang dikirim ke Google Gemini"),
    items: [
      tr("Kalimat yang kamu ketik untuk dicatat"),
      tr("Foto struk yang kamu scan"),
      tr("Pesan chat dan angka keuangan yang dibutuhkan untuk menjawabnya"),
      tr("Pada paket gratis, Google dapat memakai data kiriman untuk meningkatkan layanannya"),
    ],
  },
];

export default async function PrivacyPage() {
  const t = await getT();
  await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <header className="relative flex items-center justify-center">
        <Link href="/account" aria-label={t("Kembali")} className="absolute left-0 -ml-2 grid h-10 w-10 place-items-center rounded-full">
          <ChevronIcon width={22} height={22} className="rotate-180" />
        </Link>
        <h1 className="font-display text-lg font-semibold">{t("Privasi data")}</h1>
      </header>
      {SECTIONS.map((section) => (
        <section key={section.title} className="card p-4">
          <h2 className="text-sm font-semibold">{t(section.title)}</h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-muted">
            {section.items.map((item) => (
              <li key={item} className="mt-1">
                {t(item)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
