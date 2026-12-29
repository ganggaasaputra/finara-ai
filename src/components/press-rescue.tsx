"use client";

import { useEffect } from "react";

const PRESSABLE = "a[href], button, label, summary, input, select, textarea";

/**
 * Selama animasi pindah halaman, browser menampilkan salinan halamannya, dan salinan tidak bisa ditekan.
 * Di sini ketukan langsung menyelesaikan animasinya, supaya pengguna yang cepat tidak perlu mengetuk dua kali.
 */
export function PressRescue() {
  useEffect(() => {
    // Klik mouse yang dimulai saat halamannya masih bergeser jatuh ke latar. Teruskan ke tombol yang ada di bawah kursornya.
    function onClick(e: MouseEvent) {
      if (e.target instanceof Element && e.target.closest(PRESSABLE)) return;
      const pressed = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(PRESSABLE);
      if (pressed?.matches("input, select, textarea")) pressed.focus();
      else pressed?.click();
    }
    function onDown(e: PointerEvent) {
      const moving = (document as Document & { activeViewTransition?: ViewTransition | null }).activeViewTransition;
      if (!moving || !e.isPrimary) return;
      moving.ready.then(() => moving.skipTransition()).catch(() => {});
      window.addEventListener("click", onClick, { capture: true, once: true });
    }
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, []);
  return null;
}
