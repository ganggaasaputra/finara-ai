"use client";

import { useRouter } from "next/navigation";
import Link from "@/components/link";
import { ChevronIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

// Tombol panah kembali di pojok kiri atas halaman. `className` hanya untuk posisi dan jarak.

const shape = "-ml-2 grid h-10 w-10 place-items-center rounded-full";
const arrow = <ChevronIcon width={22} height={22} className="rotate-180" />;

/** Kembali ke halaman tertentu. */
export function BackLink({ href, className = "" }: { href: string; className?: string }) {
  const t = useT();
  return (
    <Link href={href} transitionTypes={["nav-back"]} aria-label={t("Kembali")} className={`${shape} ${className}`}>
      {arrow}
    </Link>
  );
}

/** Kembali ke langkah sebelumnya di halaman yang sama. */
export function BackStep({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  const t = useT();
  return (
    <button type="button" aria-label={t("Kembali")} onClick={onClick} className={`${shape} ${className}`}>
      {arrow}
    </button>
  );
}

/** Kembali ke halaman sebelumnya; kalau dibuka langsung tanpa riwayat, ke Beranda. */
export function BackHistory() {
  const router = useRouter();
  return <BackStep className="self-start" onClick={() => (window.history.length > 1 ? router.back() : router.push("/dashboard"))} />;
}
