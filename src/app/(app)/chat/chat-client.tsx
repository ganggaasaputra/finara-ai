"use client";

import { useEffect, useRef, useState } from "react";
import { FinaraBot } from "@/components/finara-bot";
import { Spinner } from "@/components/form";
import { CameraIcon, SendIcon } from "@/components/ui";
import { shortDateTime } from "@/lib/finance/summary";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { scanReceipt } from "../transactions/receipt-actions";
import { ReceiptScanner } from "../transactions/receipt-scanner";
import { NewChatButton } from "./new-chat-button";
import { useTranslation } from "./use-translation";

/** `foreign` = pesan lama yang masih berbahasa lain dan sedang menunggu terjemahannya. */
type Msg = { id?: string; role: "user" | "assistant"; content: string; at?: string; foreign?: boolean };

/** Teks biasa. **Tebal** ditampilkan tebal, dan tanda bintang markdown lainnya dibuang. */
function Text({ children }: { children: string }) {
  return (
    <>
      {children.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part.replaceAll("*", "")))}
    </>
  );
}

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

// wrap-anywhere: alamat web atau kata yang sangat panjang ikut turun baris, bukan melebarkan halaman.
const bubble = "w-fit min-w-0 max-w-full whitespace-pre-wrap wrap-anywhere rounded-[20px]! px-4 py-3 text-sm";
// Di layar lebar pesan sudah berada di atas panel kaca, jadi gelembung asisten cukup berupa cekungan tanpa bayangan.
const botCard = "card md:bg-paper! md:shadow-none!";

export function ChatClient({
  history,
  ideas,
  initialInput,
  name,
  avatar,
}: {
  history: Msg[];
  /** Contoh pertanyaan untuk chat yang masih kosong. */
  ideas: string[];
  initialInput: string;
  /** Nama panggilan; kosong bila belum diisi. */
  name: string;
  avatar: string | null;
}) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const [messages, setMessages] = useState<Msg[]>(history);
  const [input, setInput] = useState(initialInput);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const followEnd = useRef(true);

  useEffect(() => {
    if (followEnd.current) endRef.current?.scrollIntoView({ block: "end" });
    followEnd.current = true;
  }, [messages, loading]);

  const translation = useTranslation(history.some((m) => m.foreign), (items) => {
    // Tinggi pesan berubah: tetap di pesan terakhir, kecuali pengguna sedang membaca pesan di atas.
    followEnd.current = (endRef.current?.getBoundingClientRect().top ?? 0) < window.innerHeight;
    setMessages((all) => all.map((m) => (m.id && items[m.id] ? { ...m, content: items[m.id], foreign: false } : m)));
  });
  const waiting = (m: Msg) => (translation.busy && m.foreign ? "opacity-50" : "");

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
      // Sesi berakhir atau terkunci PIN: muat ulang mengarahkan ke halaman masuk atau layar kunci.
      if (res.status === 401) return window.location.reload();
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
        aria-busy={translation.busy}
        className={`flex flex-1 flex-col gap-3 pb-4 md:min-h-0 md:overflow-y-auto md:[scrollbar-width:thin] md:px-6 md:pt-6 ${messages.length > 0 ? "md:pb-16" : ""}`}
      >
        <div className="flex items-end gap-2">
          <FinaraBot />
          <div className="flex flex-col gap-2">
            <p className={`${botCard} ${bubble}`}>{name ? t("Hai, {name}! Aku Finara, teman ngobrol soal uangmu 👋", { name }) : t("Hai! Aku Finara, teman ngobrol soal uangmu 👋")}</p>
            <p className={`${botCard} ${bubble}`}>{t("Tanya apa saja, santai saja. Bisa soal pengeluaran, budget, nabung, atau cara memakai aplikasi ini.")}</p>
          </div>
        </div>
        {messages.length === 0 && (
          <div className="ml-10 flex flex-wrap gap-2">
            {ideas.map((idea) => (
              <button key={idea} type="button" onClick={() => send(idea)} className="rounded-full bg-accent-soft px-3 py-2 text-left text-xs font-medium text-accent">
                {idea}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex flex-col items-end gap-1">
              <div className="flex max-w-[85%] items-end gap-2 md:max-w-[min(70%,42rem)]">
                <p className={`${bubble} glass-accent rounded-br-md! transition-opacity duration-300 ${waiting(m)}`}>{m.content}</p>
                <UserAvatar image={avatar} initial={(name || "?").charAt(0).toUpperCase()} />
              </div>
              {m.at && <p className="mr-10 text-[0.625rem] text-muted">{shortDateTime(new Date(m.at), tag)}</p>}
            </div>
          ) : (
            <div key={i} className="flex flex-col gap-1">
              <div className="flex max-w-[90%] items-end gap-2 md:max-w-[min(75%,42rem)]">
                <FinaraBot />
                <p className={`${botCard} ${bubble} rounded-bl-md! transition-opacity duration-300 ${waiting(m)}`}>
                  <Text>{m.content}</Text>
                </p>
              </div>
              {m.at && <p className="ml-10 text-[0.625rem] text-muted">{shortDateTime(new Date(m.at), tag)}</p>}
            </div>
          ),
        )}

        {translation.busy && (
          <p role="status" className="flex items-center justify-center gap-2 text-xs text-muted">
            <Spinner />
            {t("Menerjemahkan chat…")}
          </p>
        )}
        {translation.error && (
          <p role="alert" className="text-center text-xs text-muted">
            {translation.error}{" "}
            <button type="button" onClick={translation.retry} className="font-semibold text-accent">
              {t("Coba lagi")}
            </button>
          </p>
        )}

        {loading && (
          <div className="flex items-end gap-2" role="status">
            <FinaraBot />
            <p className={`${botCard} flex gap-1 rounded-[20px]! px-4 py-4`}>
              <span className="sr-only">{t("Finara sedang mengetik")}</span>
              {[0, 150, 300].map((delay) => (
                <span key={delay} style={{ animationDelay: `${delay}ms` }} className="h-2 w-2 animate-bounce rounded-full bg-muted/50" />
              ))}
            </p>
          </div>
        )}
        {/* Jarak gulir, supaya pesan terakhir tidak tertutup kolom ketik dan tombol "+". */}
        <div ref={endRef} className="scroll-mb-48 md:scroll-mb-16" />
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
        {/* Pesan yang lewat di belakang kolom ketik memudar ke tepi layar, tidak terpotong garis. */}
        <div className={`pointer-events-auto relative pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:before:absolute max-md:before:-inset-x-4 max-md:before:-top-5 max-md:before:bottom-0 max-md:before:-z-1 max-md:before:edge-bottom md:px-6 md:pb-5 ${messages.length > 0 ? "" : "pt-2"}`}>
          {/* Satu pil: kamera di kiri, kolom ketik di tengah, tombol kirim di kanan. */}
          <div className="flex items-center gap-1 rounded-full border border-line glass-bar py-1.5 pr-1.5 pl-1.5 transition focus-within:border-accent focus-within:outline-[3px] focus-within:outline-(--accent-ring)">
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
