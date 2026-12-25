import type { Metadata } from "next";
import { BackHistory } from "@/components/back";
import Link from "@/components/link";
import { MessagePage } from "@/components/message-page";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Halaman tidak ditemukan") };
}

export default async function NotFound() {
  const t = await getT();
  return (
    <MessagePage
      label={t("Error 404")}
      title={t("Halaman tidak ditemukan")}
      text={t("Halaman yang kamu cari tidak ada atau sudah dipindahkan.")}
      secondary={<BackHistory className="btn btn-quiet">{t("Halaman sebelumnya")}</BackHistory>}
    >
      <Link href="/dashboard" className="btn btn-primary">
        {t("Kembali ke Beranda")}
      </Link>
    </MessagePage>
  );
}
