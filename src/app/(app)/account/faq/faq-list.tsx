"use client";

import Link from "@/components/link";
import { useId, useState } from "react";
import { ChatIcon, PlusIcon, SearchIcon } from "@/components/ui";
import type { FaqItem } from "@/lib/faq";
import { useT } from "@/lib/i18n/provider";

export function FaqList({ items, topics }: { items: FaqItem[]; topics: readonly string[] }) {
  const t = useT();
  const base = useId();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();
  const shown = items.filter(
    (f) => (!topic || f.topic === topic) && (!needle || f.q.toLowerCase().includes(needle) || f.a.toLowerCase().includes(needle)),
  );

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition active:scale-95 ${
      active ? "border-accent bg-accent text-accent-ink" : "border-(--border) bg-surface text-muted hover:border-accent hover:text-accent"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block">
        <span className="sr-only">{t("Cari pertanyaan")}</span>
        <SearchIcon width={18} height={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Cari pertanyaan")}
          autoComplete="off"
          className="input"
          style={{ borderRadius: 999, paddingLeft: "2.75rem" }}
        />
      </label>

      <div role="group" aria-label={t("Topik")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <button type="button" aria-pressed={topic === null} onClick={() => setTopic(null)} className={chip(topic === null)}>
          {t("Semua")}
        </button>
        {topics.map((t) => (
          <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(topic === t ? null : t)} className={chip(topic === t)}>
            {t}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted" role="status">
        {t("{length} pertanyaan", { length: shown.length })}</p>

      {shown.length === 0 ? (
        <div className="card faq-in flex flex-col items-center gap-2 p-6 text-center">
          <p className="font-display text-base font-semibold">{t("Tidak ada yang cocok")}</p>
          <p className="text-sm text-muted">{t("Coba kata lain, atau tanyakan langsung ke asisten.")}</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setTopic(null);
            }}
            className="mt-1 text-sm font-medium text-accent"
          >
            {t("Hapus pencarian")}
          </button>
        </div>
      ) : (
        // Berganti kunci tiap kali filter berubah, supaya daftar masuk lagi dengan animasi.
        <ul key={`${topic}|${needle}`} className="flex flex-col gap-3">
          {shown.map((f, i) => {
            const isOpen = open === f.q;
            const id = `${base}-${i}`;
            return (
              <li
                key={f.q}
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
                className={`faq-in overflow-hidden rounded-2xl border transition-colors duration-300 ${
                  isOpen ? "border-accent bg-accent-soft" : "border-line bg-surface"
                }`}
              >
                <h2>
                  <button
                    type="button"
                    id={`${id}-q`}
                    aria-expanded={isOpen}
                    aria-controls={`${id}-a`}
                    onClick={() => setOpen(isOpen ? null : f.q)}
                    className="flex w-full items-center gap-3 px-4 py-4 text-left text-sm font-semibold transition active:scale-[0.985]"
                  >
                    <span className="flex-1">{f.q}</span>
                    <span
                      aria-hidden="true"
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                        isOpen ? "rotate-[135deg] bg-accent text-accent-ink" : "rotate-0 bg-accent-soft text-accent"
                      }`}
                    >
                      <PlusIcon width={18} height={18} />
                    </span>
                  </button>
                </h2>
                <div
                  id={`${id}-a`}
                  role="region"
                  aria-labelledby={`${id}-q`}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="px-4 pb-4 text-sm leading-relaxed text-muted">{f.a}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="card mt-2 flex items-center gap-3 p-4">
        <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fdd835] text-[#2a2a2a]">
          <ChatIcon width={22} height={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t("Belum ketemu jawabannya?")}</p>
          <p className="text-xs text-muted">{t("Tanyakan langsung ke asisten.")}</p>
        </div>
        <Link href="/chat/room" className="btn btn-primary shrink-0" style={{ minHeight: 40, padding: "0 16px", fontSize: "0.875rem" }}>
          {t("Tanya")}
        </Link>
      </div>
    </div>
  );
}
