"use client";

import { useEffect } from "react";

/** Mencatat titik sentuh pada tombol, supaya cahaya kacanya muncul tepat di bawah jari (lihat .btn::after di globals.css). */
export function TouchLight() {
  useEffect(() => {
    function onDown(e: PointerEvent) {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(".btn, .touch-light") : null;
      if (!el) return;
      const box = el.getBoundingClientRect();
      el.style.setProperty("--touch-x", `${e.clientX - box.left}px`);
      el.style.setProperty("--touch-y", `${e.clientY - box.top}px`);
    }
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}
