"use client";

import { useRouter } from "next/navigation";
import Link from "@/components/link";
import { markHistoryBack } from "@/components/page-transition";
import { ChevronIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

// Tombol panah kembali di pojok kiri atas halaman. `className` hanya untuk posisi dan jarak.

const shape = "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface [box-shadow:var(--shadow)] transition active:scale-90";
const arrow = <ChevronIcon width={20} height={20} className="-ml-0.5 rotate-180" />;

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

/** Kembali ke halaman sebelumnya; kalau dibuka langsung tanpa riwayat, ke Beranda. Diberi isi = tombol teks, bukan panah. */
export function BackHistory({ className = "self-start", children }: { className?: string; children?: React.ReactNode }) {
  const router = useRouter();
  const goBack = () => {
    if (window.history.length <= 1) return router.push("/dashboard", { transitionTypes: ["nav-back"] });
    markHistoryBack();
    router.back();
  };
  if (!children) return <BackStep className={className} onClick={goBack} />;
  return (
    <button type="button" onClick={goBack} className={className}>
      {children}
    </button>
  );
}
