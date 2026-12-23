import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";
import { InfoSections } from "../info-sections";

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
      <PageHeader title={t("Privasi data")} />
      <InfoSections sections={SECTIONS} />
    </div>
  );
}
