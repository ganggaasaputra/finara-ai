"use client";

import { useSyncExternalStore } from "react";
import { Switch } from "@/components/form";
import { useT } from "@/lib/i18n/provider";

type Theme = "light" | "dark";

// Tema tinggal di atribut data-theme pada <html>; skrip di layout mengisinya sebelum halaman tampil.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/**
 * Saklar mode gelap di halaman akun. Nama untuk pembaca layar tetap "Mode gelap" walau tulisan di sampingnya berganti,
 * supaya status nyala atau matinya selalu cocok.
 */
export function ThemeToggle() {
  const t = useT();
  const on = useSyncExternalStore(subscribe, read, () => "light" as Theme) === "dark";

  function toggle() {
    const next: Theme = on ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return <Switch on={on} onToggle={toggle} label={t("Mode gelap")} />;
}
