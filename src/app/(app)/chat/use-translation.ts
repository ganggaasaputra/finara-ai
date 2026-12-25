"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useT } from "@/lib/i18n/provider";

type Reply = { items?: Record<string, string>; more?: boolean; error?: string };

/**
 * Terjemahkan pesan lama yang bahasanya lain dari bahasa aplikasi, begitu chat dibuka. Hasilnya datang bertahap dari
 * pesan terbaru, dan tiap bagian langsung diberikan ke `onItems` (id pesan ke teksnya).
 */
export function useTranslation(needed: boolean, onItems: (items: Record<string, string>) => void) {
  const t = useT();
  const [busy, setBusy] = useState(needed);
  const [error, setError] = useState("");
  const started = useRef(false);

  async function run() {
    let failed = "";
    try {
      for (let more = true; more && !failed; ) {
        const res = await fetch("/api/chat/translate", { method: "POST" });
        // Sesi berakhir atau terkunci PIN: muat ulang mengarahkan ke halaman masuk atau layar kunci.
        if (res.status === 401) return window.location.reload();
        const reply = (await res.json()) as Reply;
        if (reply.items) onItems(reply.items);
        else failed = reply.error ?? t("Chat lama belum bisa diterjemahkan.");
        more = reply.more === true;
      }
    } catch {
      failed = t("Chat lama belum bisa diterjemahkan.");
    }
    setError(failed);
    setBusy(false);
  }

  const start = useEffectEvent(() => void run());
  useEffect(() => {
    if (!needed || started.current) return;
    started.current = true;
    start();
  }, [needed]);

  function retry() {
    setError("");
    setBusy(true);
    void run();
  }

  return { busy, error, retry };
}
