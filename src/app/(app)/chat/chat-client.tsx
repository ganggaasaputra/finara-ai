"use client";

import { useEffect, useRef, useState } from "react";
import { BackHistory } from "@/components/back";
import { FinaraBot } from "@/components/finara-bot";
import { Spinner } from "@/components/form";
import Link from "@/components/link";
import { CameraIcon, MicIcon, SendIcon, StopIcon, VolumeIcon } from "@/components/ui";
import { pagePhrases } from "@/lib/app-pages";
import { shortDateTime } from "@/lib/finance/summary";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { scanReceipt } from "../transactions/receipt-actions";
import { ReceiptScanner } from "../transactions/receipt-scanner";
import { NewChatButton } from "./new-chat-button";
import { useSpeech } from "./use-speech";
import { useTranslation } from "./use-translation";
import { VoiceBar } from "./voice-bar";

/** `foreign` = pesan lama yang masih berbahasa lain dan sedang menunggu terjemahannya. */
type Msg = { id?: string; role: "user" | "assistant"; content: string; at?: string; foreign?: boolean };

/** Teks biasa. **Tebal** ditampilkan tebal, nama halaman ("halaman Budget") menjadi tautan, dan tanda bintang lainnya dibuang. */
function Text({ children }: { children: string }) {
  const t = useT();
  const pages = pagePhrases(t);
  // Tidak ada tanda khusus regex di nama halamannya, dan tidak ada nama yang menjadi awalan nama lain.
  const names = new RegExp(`\\b(${pages.map((p) => p.text).join("|")})\\b`, "gi");
  const linked = (text: string) =>
    text.split(names).map((part, i) =>
      i % 2 ? (
        <Link key={i} href={pages.find((p) => p.text.toLowerCase() === part.toLowerCase())?.href ?? "/dashboard"} className="font-medium text-accent underline decoration-accent/40 underline-offset-2">
          {part}
        </Link>
      ) : (
        part.replaceAll("*", "")
      ),
    );
  return <>{children.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{linked(part)}</strong> : linked(part)))}</>;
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
  const [recording, setRecording] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const speech = useSpeech();
  const micRef = useRef<HTMLButtonElement>(null);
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

  function record() {
    setVoiceError("");
    speech.unlock();
    setRecording(true);
  }

  function closeRecorder(error = "") {
    setRecording(false);
    setVoiceError(error);
    requestAnimationFrame(() => micRef.current?.focus());
  }

  /** `spoken` = pertanyaannya diucapkan, jadi jawabannya juga dibacakan. */
  async function send(text: string, spoken = false) {
    const message = text.trim();
    if (!message || loading) return;
    if (!spoken) speech.stop();
    setVoiceError("");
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
      // Setelah pertanyaan tadi, jawabannya menjadi pesan berikutnya.
      if (spoken && data.reply) speech.speak(messages.length + 1, data.reply);
      reply = data.reply ?? data.error ?? t("Terjadi kesalahan. Coba kirim ulang.");
    } catch {
      reply = t("Tidak bisa terhubung ke server. Periksa koneksi lalu kirim ulang.");
    }
    setMessages((m) => [...m, { role: "assistant", content: reply, at: new Date().toISOString() }]);
    setLoading(false);
  }

  return (
    <div className="flex flex-1 flex-col md:min-h-0">
      {/* Kaca yang melayang di atas pesan. Di HP, pesan yang lewat di belakangnya memburam sampai ke tepi layar. */}
      <header className="sticky top-0 z-10 -mx-4 -mt-6 px-4 pt-2 max-md:before:absolute max-md:before:inset-x-0 max-md:before:top-0 max-md:before:-bottom-3 max-md:before:-z-1 max-md:before:edge-top md:absolute md:inset-x-0 md:m-0 md:p-4">
        <div className="flex h-14 items-center gap-2 rounded-full glass-bar px-2">
          {/* Kembali ke halaman asal, misalnya Beranda atau FAQ. */}
          <BackHistory className="" />
          <h1 className="min-w-0 flex-1 truncate text-center font-display text-lg font-bold">Finara AI</h1>
          <div className="w-10 shrink-0">{messages.length > 0 && <NewChatButton disabled={loading} />}</div>
        </div>
      </header>
      <div
        role="log"
        aria-live="polite"
        aria-busy={translation.busy}
        className="flex flex-1 flex-col gap-3 pt-5 pb-4 md:min-h-0 md:overflow-y-auto md:px-6 md:pt-24 md:[mask-image:linear-gradient(to_bottom,transparent_1rem,#000_5.5rem)] md:[scrollbar-width:thin]"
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
              {/* Tingginya tetap, supaya posisi gulir tidak bergeser saat tombolnya baru muncul. */}
              <div className="ml-10 flex min-h-7 items-center gap-1 text-[0.625rem] text-muted">
                {m.at && <p>{shortDateTime(new Date(m.at), tag)}</p>}
                {speech.ready && (
                  <button
                    type="button"
                    onClick={() => (speech.speaking === i ? speech.stop() : speech.speak(i, m.content))}
                    aria-label={speech.speaking === i ? t("Berhenti membacakan") : t("Bacakan jawaban")}
                    title={speech.speaking === i ? t("Berhenti membacakan") : t("Bacakan jawaban")}
                    className={`relative grid h-7 w-7 place-items-center rounded-full transition before:absolute before:-inset-2 hover:bg-accent-soft hover:text-accent active:scale-90 ${speech.speaking === i ? "bg-accent-soft text-accent" : ""}`}
                  >
                    {speech.speaking === i ? <StopIcon width={16} height={16} /> : <VolumeIcon width={16} height={16} />}
                  </button>
                )}
              </div>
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
        {/* Jarak gulir, supaya pesan terakhir tidak tertutup kolom ketik. */}
        <div ref={endRef} className="scroll-mb-32 md:scroll-mb-4" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="pointer-events-none sticky bottom-0"
      >
        {/* Pesan yang lewat di belakang kolom ketik memudar ke tepi layar, tidak terpotong garis. */}
        <div className="pointer-events-auto relative pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:before:absolute max-md:before:-inset-x-4 max-md:before:-top-5 max-md:before:bottom-0 max-md:before:-z-1 max-md:before:edge-bottom md:px-6 md:pb-5">
          {voiceError && (
            <p role="alert" className="mb-2 rounded-3xl glass-bar px-4 py-2.5 text-sm text-over">
              {voiceError}
            </p>
          )}
          {recording ? (
            <VoiceBar
              onClose={closeRecorder}
              onText={(text) => {
                closeRecorder();
                void send(text, true);
              }}
            />
          ) : (
            // Satu pil: kamera di kiri, kolom ketik di tengah, tombol bicara atau kirim di kanan.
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
              {/* Kolom kosong: tombolnya untuk bicara. Begitu ada tulisan, menjadi tombol kirim. */}
              {input.trim() === "" ? (
                <button key="mic" ref={micRef} type="button" onClick={record} disabled={loading} aria-label={t("Bicara")} title={t("Bicara")} className="btn btn-primary h-10 w-10 shrink-0" style={{ padding: 0, minHeight: 40 }}>
                  <MicIcon width={20} height={20} />
                </button>
              ) : (
                <button key="send" disabled={loading} aria-label={t("Kirim")} title={t("Kirim")} className="btn btn-primary h-10 w-10 shrink-0" style={{ padding: 0, minHeight: 40 }}>
                  <SendIcon width={20} height={20} />
                </button>
              )}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
