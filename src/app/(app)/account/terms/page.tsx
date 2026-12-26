import type { Metadata } from "next";
import Link from "@/components/link";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";
import { InfoSections } from "../info-sections";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Syarat penggunaan") };
}

const SECTIONS = [
  {
    title: tr("Tentang aplikasi"),
    items: [
      tr("Finara AI dibuat untuk membantu mencatat dan memahami keuanganmu sendiri."),
      tr("Aplikasi ini berjalan apa adanya, tanpa jaminan selalu tersedia atau bebas gangguan."),
      tr("Fitur dapat berubah atau dihentikan sewaktu-waktu."),
    ],
  },
  {
    title: tr("Bukan nasihat keuangan"),
    items: [
      tr("Ringkasan, saran, dan jawaban dari asisten AI bersifat informasi umum, bukan nasihat investasi atau pajak."),
      tr("AI bisa keliru membaca struk atau menghitung. Periksa kembali angka penting sebelum mengambil keputusan."),
    ],
  },
  {
    title: tr("Tanggung jawabmu"),
    items: [
      tr("Jaga kerahasiaan password dan PIN. Jangan bagikan ke siapa pun."),
      tr("Pastikan data yang kamu catat benar dan milikmu sendiri."),
      tr("Jangan memakai aplikasi ini untuk hal yang melanggar hukum."),
    ],
  },
  {
    title: tr("Layanan pihak ketiga"),
    items: [
      tr("Login dan penyimpanan data memakai Supabase, hosting memakai Vercel, dan fitur AI memakai Google Gemini."),
      tr("Email pengingat tagihan, bila kamu nyalakan, dikirim lewat Resend."),
      tr("Rincian data yang dikirim ke tiap layanan ada di halaman Privasi data."),
    ],
  },
];

export default async function TermsPage() {
  const t = await getT();
  await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <PageHeader title={t("Syarat penggunaan")} />
      <InfoSections sections={SECTIONS} />
      <p className="text-center text-xs text-muted">
        {t("Baca juga")}{" "}
        <Link href="/account/privacy" className="font-semibold text-accent">
          {t("Privasi data")}
        </Link>
        .
      </p>
    </div>
  );
}
