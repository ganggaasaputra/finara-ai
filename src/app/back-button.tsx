"use client";

import { useRouter } from "next/navigation";
import { ChevronIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

/** Kembali ke halaman sebelumnya; kalau dibuka langsung tanpa riwayat, ke Beranda. */
export function BackButton() {
  const t = useT();
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={t("Kembali")}
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/dashboard"))}
      className="-ml-2 grid h-10 w-10 place-items-center self-start rounded-full"
    >
      <ChevronIcon width={22} height={22} className="rotate-180" />
    </button>
  );
}
