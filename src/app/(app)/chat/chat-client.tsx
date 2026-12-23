"use client";

import { useEffect, useRef, useState } from "react";
import { CameraIcon, SendIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";
import { scanReceipt } from "../transactions/receipt-actions";
import { ReceiptScanner } from "../transactions/receipt-scanner";
import { NewChatButton } from "./new-chat-button";

export type Msg = { role: "user" | "assistant"; content: string; at?: string };

const SUGGESTIONS = [tr("Kenapa bulan ini boros?"), tr("Sisa budget saya berapa?"), tr("Bagaimana cara scan struk?")];

const time = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));

/** Teks biasa. **Tebal** ditampilkan tebal, dan tanda bintang markdown lainnya dibuang. */
function Text({ children }: { children: string }) {
  return (
    <>
      {children.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part.replaceAll("*", "")))}
    </>
  );
}

// Avatar asisten: kepala robot di lingkaran kuning.
export const Bot = () => (
  <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#fdd835] text-[#2a2a2a]">
    <svg viewBox="0 0 48 48" width="20" height="20">
      <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 12V6" />
        <rect x="8" y="12" width="32" height="27" rx="9" />
        <path d="M4 22v8M44 22v8M18 32h12" />
      </g>
      <circle cx="24" cy="5" r="3" fill="currentColor" />
      <circle cx="17" cy="24" r="3" fill="currentColor" />
      <circle cx="31" cy="24" r="3" fill="currentColor" />
    </svg>
  </span>
);

/** Avatar pengguna: foto profil kalau ada, kalau tidak huruf pertama namanya. */
function UserAvatar({ image, initial }: { image: string | null; initial: string }) {
  if (image) {
    // Data URL kecil dari database, tidak perlu optimasi gambar.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
      {initial}
    </span>
  );
}

const bubble = "w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm";
// Di layar lebar pesan berada di atas panel putih, jadi gelembung asisten memakai warna latar halaman.
const botCard = "card md:bg-paper! md:shadow-none!";

export function ChatClient({
  history = [],
  initialInput = "",
  initial,
  avatar = null,
}: {
  history?: Msg[];
  initialInput?: string;
  initial: string;
  avatar?: string | null;
}) {
  const t = useT();
  const [messages, setMessages] = useState<Msg[]>(history);
  const [input, setInput] = useState(initialInput);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, loading]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setMessages((m) => [...m, { role: "user", content: message, at: new Date().toISOString() }]);
    setInput("");
    setLoading(true);
    let reply: string;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      reply = data.reply ?? data.error ?? t("Terjadi kesalahan. Coba kirim ulang.");
    } catch {
      reply = t("Tidak bisa terhubung ke server. Periksa koneksi lalu kirim ulang.");
    }
    setMessages((m) => [...m, { role: "assistant", content: reply, at: new Date().toISOString() }]);
    setLoading(false);
  }

  return (
    <div className="flex flex-1 flex-col md:min-h-0">
      <div
        role="log"
        aria-live="polite"
        className={`flex flex-1 flex-col gap-3 pb-4 md:min-h-0 md:overflow-y-auto md:[scrollbar-width:thin] md:px-6 md:pt-6 ${messages.length > 0 ? "md:pb-16" : ""}`}
      >
        <p className="text-xs text-muted md:hidden">{t("Asisten Finara AI")}</p>
        <div className="flex items-end gap-2">
          <Bot />
          <div className="flex flex-col gap-2">
            <p className={`${botCard} ${bubble}`}>{t("Halo! Ada yang bisa dibantu soal keuanganmu?")}</p>
            <p className={`${botCard} ${bubble}`}>{t("Kamu juga bisa bertanya cara memakai aplikasi ini.")}</p>
          </div>
        </div>
        {messages.length === 0 && (
          <div className="ml-10 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => send(t(s))} className="rounded-full bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent">
                {t(s)}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex flex-col items-end gap-1">
              <div className="flex max-w-[85%] items-end gap-2 md:max-w-[min(70%,42rem)]">
                <p className={`${bubble} rounded-br-sm bg-accent text-accent-ink`}>{m.content}</p>
                <UserAvatar image={avatar} initial={initial} />
              </div>
              {m.at && <p className="mr-10 text-[0.625rem] text-muted">{time(m.at)}</p>}
            </div>
          ) : (
            <div key={i} className="flex flex-col gap-1">
              <div className="flex max-w-[90%] items-end gap-2 md:max-w-[min(75%,42rem)]">
                <Bot />
                <p className={`${botCard} ${bubble} rounded-bl-sm`}>
                  <Text>{m.content}</Text>
                </p>
              </div>
              {m.at && <p className="ml-10 text-[0.625rem] text-muted">{time(m.at)}</p>}
            </div>
          ),
        )}

        {loading && (
          <div className="flex items-end gap-2" role="status">
            <Bot />
            <p className={`${botCard} flex gap-1 rounded-2xl px-4 py-4`}>
              <span className="sr-only">{t("Asisten sedang mengetik")}</span>
              {[0, 150, 300].map((delay) => (
                <span key={delay} style={{ animationDelay: `${delay}ms` }} className="h-2 w-2 animate-bounce rounded-full bg-line" />
              ))}
            </p>
          </div>
        )}
        {/* Jarak gulir di layar lebar, supaya pesan terakhir berhenti di atas tombol "+". */}
        <div ref={endRef} className="md:scroll-mb-16" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="pointer-events-none sticky bottom-0"
      >
        {/* Tombol "+" (chat baru) tepat di atas tombol kirim; baru muncul setelah ada pesan. */}
        {messages.length > 0 && (
          // Tanpa latar: tombol melayang di atas pesan. Hanya klik pada tombolnya yang ditangkap.
          <div className="mb-2 flex justify-end pr-[7px] md:absolute md:right-6 md:bottom-full">
            <NewChatButton />
          </div>
        )}
        {/* Latar hanya di belakang kotak ketik, supaya pesan tidak berjalan di bawahnya. */}
        <div className={`pointer-events-auto bg-paper pb-[max(0.75rem,env(safe-area-inset-bottom))] md:bg-transparent md:px-6 md:pb-5 ${messages.length > 0 ? "" : "pt-2"}`}>
          {/* Satu pil: kamera di kiri, kolom ketik di tengah, tombol kirim di kanan. */}
          <div className="flex items-center gap-1 rounded-full border border-(--border) bg-surface py-1.5 pr-1.5 pl-1.5 shadow-sm focus-within:border-accent focus-within:ring-[3px] focus-within:ring-(--accent-ring)">
            <ReceiptScanner
              icon={<CameraIcon width={22} height={22} />}
              scan={scanReceipt}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-soft hover:text-accent"
            />
            <input
              aria-label={t("Pesan")}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              autoComplete="off"
              placeholder={t("Tulis pesan")}
              className="bare-input h-10 min-w-0 flex-1 bg-transparent px-1 text-base placeholder:text-muted/70"
            />
            <button
              disabled={loading || input.trim() === ""}
              aria-label={t("Kirim")}
              className="btn btn-primary h-10 w-10 shrink-0"
              style={{ padding: 0, minHeight: 40 }}
            >
              <SendIcon width={20} height={20} />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
