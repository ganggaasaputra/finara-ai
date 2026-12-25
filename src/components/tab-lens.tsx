"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

/**
 * Menu yang langsung berpindah saat ditekan, tidak menunggu server. `current` adalah nomor tab halaman yang sedang tampil
 * (-1 bila tidak ada); selama halaman tujuan dimuat, `shown` sudah menunjuk ke tujuannya.
 */
export function useTabs(current: number) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [shown, setShown] = useOptimistic(current);

  /** Untuk onNavigate pada tautan ke tab nomor `index`. Ctrl+klik dan klik tengah tetap membuka tab browser baru. */
  const go = (index: number, href: string) => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (index === shown && pending) return;
    start(() => {
      setShown(index);
      router.push(href, index < current ? { transitionTypes: ["nav-back"] } : undefined);
    });
  };

  return { shown, pending, go };
}

/** Lensa kaca di belakang tab aktif. Induknya harus `relative` dengan kolom yang sama lebar. `gap` = jarak ke tepi, dalam px. */
export function TabLens({ index, count, pending, gap = 6, className = "" }: { index: number; count: number; pending: boolean; gap?: number; className?: string }) {
  // Arah gerak dibandingkan dengan posisi sebelumnya, untuk menentukan tepi mana yang bergerak lebih dulu.
  // Di halaman yang tidak ada di menu (index -1), lensanya memudar di tempat terakhirnya.
  const [last, setLast] = useState({ index, at: Math.max(index, 0), back: false });
  if (last.index !== index) setLast({ index, at: index < 0 ? last.at : index, back: index < last.at });

  const side = (columns: number) => `calc(${(columns / count) * 100}% + ${gap}px)`;
  return (
    <span
      aria-hidden="true"
      className={`glass-lens pointer-events-none absolute ${last.back ? "lens-prev" : "lens-next"} ${pending ? "lens-busy" : ""} ${index < 0 ? "opacity-0" : ""} ${className}`}
      style={{ top: gap, bottom: gap, left: side(last.at), right: side(count - 1 - last.at) }}
    />
  );
}
