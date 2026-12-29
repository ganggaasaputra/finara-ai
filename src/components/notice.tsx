"use client";

import { useRef, useState, type ReactNode } from "react";
import { TimedAlert } from "@/components/timed-alert";

type Tone = "success" | "error";

/**
 * Pesan hasil di atas halaman, untuk aksi yang tidak memuat ulang halamannya. Layarnya digeser ke pesannya, karena
 * tombolnya sering jauh di bawah. Pasang `node` tepat di bawah kepala halaman, lalu panggil `show`.
 */
export function useNotice(): [node: ReactNode, show: (text: string, tone?: Tone) => void] {
  const place = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState<{ text: string; tone: Tone; at: number } | null>(null);
  function show(text: string, tone: Tone = "success") {
    if (!text) return;
    setMessage({ text, tone, at: Date.now() });
    place.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  const node = (
    <div ref={place} className={`scroll-mt-24 ${message ? "" : "-mb-4 md:-mb-5"}`}>
      {message && (
        <TimedAlert key={message.at} tone={message.tone} onHide={() => setMessage(null)}>
          {message.text}
        </TimedAlert>
      )}
    </div>
  );
  return [node, show];
}
