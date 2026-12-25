"use client";

import { useLayoutEffect, useRef, ViewTransition, type ReactNode } from "react";

// Perpindahan halus antar halaman aplikasi. Gerakannya diatur di globals.css (".page-forward" dan ".page-back").
// Dipasang lewat template.tsx, karena template dibuat ulang setiap kali halamannya berganti; layout tidak.

/** Tautan mundur dan tab di sebelah kiri memakai transitionTypes ["nav-back"]; selain itu dianggap maju. */
const DIRECTION = { "nav-back": "page-back", default: "page-forward" };

// Tombol "sebelumnya" memakai riwayat browser, dan React sengaja tidak menganimasikan itu. Jadi gerak masuknya dimainkan sendiri.
let wentBack = false;
export function markHistoryBack() {
  wentBack = true;
}

export function PageShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!wentBack) return;
    wentBack = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.animate([{ opacity: 0, translate: "-28px" }, { opacity: 1, translate: "0" }], { duration: 320, easing: "cubic-bezier(0.22, 0.8, 0.24, 1)" });
  }, []);

  return (
    <ViewTransition enter={DIRECTION} exit={DIRECTION} default="none">
      <div ref={ref}>{children}</div>
    </ViewTransition>
  );
}
