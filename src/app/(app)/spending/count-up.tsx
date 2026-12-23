"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { formatRupiah } from "@/lib/dates";

/**
 * Nominal rupiah yang berhitung naik dari 0 (atau dari angka sebelumnya) saat halaman terbuka.
 * Tanpa JavaScript atau dengan "kurangi gerakan", angka akhir langsung tampil.
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let frame = 0;
    setShown(start);
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 750);
      setShown(Math.round(start + (value - start) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(step);
      else from.current = value;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={`tabular-nums ${className ?? ""}`} aria-label={formatRupiah(value)}>
      {formatRupiah(shown)}
    </span>
  );
}
