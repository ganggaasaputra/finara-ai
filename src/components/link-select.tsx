"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { ChevronIcon } from "@/components/ui";

type Props = {
  label: string;
  value: string;
  options: { value: string; label: string; href: string }[];
  /** Pilihannya tidak masuk riwayat browser, jadi tombol kembali langsung keluar dari halaman ini. */
  replace?: boolean;
};

/** Tombol pilihan berbentuk pil: diklik, lalu memilih satu dari daftarnya membuka halaman pilihan itu. */
export function LinkSelect({ label, value, options, replace }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  // Pilihan baru langsung terlihat, tidak menunggu halamannya selesai dimuat.
  const [shown, setShown] = useOptimistic(value);

  function choose(next: string) {
    const option = options.find((o) => o.value === next);
    if (!option) return;
    start(() => {
      setShown(next);
      router[replace ? "replace" : "push"](option.href);
    });
  }

  return (
    <label className={`relative inline-block transition-opacity ${pending ? "opacity-60" : ""}`}>
      <select
        aria-label={label}
        value={shown}
        onChange={(e) => choose(e.target.value)}
        // 16px di layar sentuh, supaya iPhone tidak memperbesar halaman saat pilihannya dibuka.
        className="cursor-pointer appearance-none rounded-full bg-accent-soft py-2 pl-4 pr-9 text-base font-medium pointer-fine:text-sm text-accent transition active:scale-95"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronIcon width={14} height={14} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rotate-90 text-accent" />
    </label>
  );
}
