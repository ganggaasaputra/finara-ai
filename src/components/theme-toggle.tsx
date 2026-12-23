"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/provider";

type Theme = "light" | "dark";

// Tema tinggal di atribut data-theme pada <html>; skrip di layout mengisinya sebelum halaman tampil.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Saklar mode gelap di halaman akun. */
export function ThemeToggle() {
  const t = useT();
  const theme = useSyncExternalStore(subscribe, read, () => "light" as Theme);
  const on = theme === "dark";

  function toggle() {
    const next: Theme = on ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={t("Mode gelap")}
      onClick={toggle}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 active:scale-95 ${on ? "bg-accent" : "bg-line"}`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ease-out ${on ? "translate-x-5" : ""}`}
      />
    </button>
  );
}
