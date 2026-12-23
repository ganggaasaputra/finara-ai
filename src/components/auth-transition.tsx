import { ViewTransition, type ReactNode } from "react";

// Perpindahan halus antara onboarding, masuk, dan daftar. Gerakannya diatur di globals.css (".auth-*").
// Browser yang belum mendukung tetap berpindah halaman seperti biasa, hanya tanpa animasi.

/** Tautan mundur memakai transitionTypes ["nav-back"]; selain itu dianggap maju. */
const DIRECTION = { "nav-back": "auth-back", default: "auth-forward" };

/** Pembungkus isi satu halaman. Harus menjadi elemen paling luar di halamannya. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={DIRECTION} exit={DIRECTION} default="none">
      {children}
    </ViewTransition>
  );
}

/** Panel biru. Namanya sama di semua halaman, jadi panelnya diam dan hanya isinya yang berganti. */
export function PanelTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition name="auth-panel" share="auth-panel" default="none">
      {children}
    </ViewTransition>
  );
}
