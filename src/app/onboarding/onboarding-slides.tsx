"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PanelTransition } from "@/components/auth-transition";
import { FinaraBrand } from "@/components/finara-logo";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";
import { AskScene, ReceiptScene, TypeScene } from "./scenes";

const SLIDES = [
  {
    Scene: TypeScene,
    title: tr("Catat pengeluaran cukup dengan satu kalimat"),
    text: tr("Tulis seperti mengirim pesan. Nominal, kategori, dan tanggalnya terisi sendiri."),
  },
  {
    Scene: ReceiptScene,
    title: tr("Foto struknya, biar AI yang membaca"),
    text: tr("Nama toko, tanggal, dan total belanja terbaca otomatis. Kamu tinggal memeriksanya."),
  },
  {
    Scene: AskScene,
    title: tr("Tanya ke mana saja uangmu pergi"),
    text: tr("Asisten menjawab dari catatan keuanganmu sendiri, lengkap dengan angkanya."),
  },
];

const clamp = (i: number) => Math.max(0, Math.min(SLIDES.length - 1, i));

/** Perkenalan tiga layar. HP: panel biru di atas, teks di bawah. Layar lebar: dua kolom seperti halaman masuk. */
export function OnboardingSlides() {
  const t = useT();
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const last = index === SLIDES.length - 1;

  const move = (step: number) => setIndex((i) => clamp(i + step));

  // Panah kiri dan kanan di keyboard, untuk pengguna desktop.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") setIndex((i) => clamp(i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => clamp(i - 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function finish() {
    // Supaya pengunjung yang sudah melihat ini langsung dibawa ke halaman masuk.
    document.cookie = "onboarded=1; path=/; max-age=31536000; samesite=lax";
    router.push("/login");
  }

  return (
    <div
      className="relative flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[1.05fr_1fr]"
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const moved = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(moved) > 50) move(moved < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <PanelTransition>
        <div className="flex flex-1 flex-col overflow-hidden rounded-b-[32px] bg-hero text-hero-ink lg:rounded-none">
          <div className="px-6 py-5 max-md:[@media(max-height:600px)]:py-3 lg:px-12 lg:pt-12">
            <FinaraBrand onDark />
          </div>
          <div
            className="flex flex-1 items-center transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {SLIDES.map(({ Scene, title }) => (
              <div key={title} className="flex w-full shrink-0 justify-center px-5 pb-8 pt-2 max-md:[@media(max-height:600px)]:pb-5 lg:pb-24">
                <Scene />
              </div>
            ))}
          </div>
        </div>
      </PanelTransition>

      {!last && (
        <button
          type="button"
          onClick={finish}
          className="absolute right-3 top-4 max-md:[@media(max-height:600px)]:top-2 rounded-full px-3 py-3 text-sm font-medium text-hero-ink outline-current! transition hover:opacity-80 lg:right-9 lg:top-9 lg:text-muted lg:hover:text-ink lg:hover:opacity-100"
        >
          {t("Lewati")}
        </button>
      )}

      <div className="mx-auto flex w-full max-w-md flex-col px-6 pb-8 pt-7 max-md:[@media(max-height:600px)]:pb-5 max-md:[@media(max-height:600px)]:pt-5 lg:max-w-xl lg:justify-center lg:px-12 lg:py-24">
        {/* Semua teks ditumpuk di sel yang sama, jadi tombol di bawahnya tidak bergeser saat layar berganti. */}
        <div className="grid">
          {SLIDES.map(({ title, text }, i) => (
            <section
              key={title}
              inert={i !== index}
              className={`[grid-area:1/1] transition duration-500 ease-out ${i === index ? "" : `opacity-0 ${i < index ? "-translate-x-6" : "translate-x-6"}`}`}
            >
              <h1 className="text-balance font-display text-2xl font-semibold lg:text-4xl lg:font-bold xl:text-[2.75rem] xl:leading-[1.2]">{t(title)}</h1>
              <p className="mt-3 text-pretty text-sm text-muted lg:mt-5 lg:text-lg lg:leading-relaxed">{t(text)}</p>
            </section>
          ))}
        </div>

        <div className="mt-3 flex lg:mt-8">
          {SLIDES.map(({ title }, i) => (
            <button
              key={title}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t("Layar {n} dari {total}", { n: i + 1, total: SLIDES.length })}
              aria-current={i === index ? "step" : undefined}
              className="group rounded-full py-4 pr-2"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-500 ease-out ${i === index ? "w-8 bg-accent" : "w-4 bg-(--border) group-hover:bg-muted"}`}
              />
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {t("Layar {n} dari {total}", { n: index + 1, total: SLIDES.length })}
        </p>

        <div className="mt-2 flex items-center gap-3 lg:mt-6">
          <button type="button" onClick={() => (last ? finish() : move(1))} className="btn btn-primary w-full lg:w-44">
            {last ? t("Mulai") : t("Lanjut")}
          </button>
          {index > 0 && (
            <button type="button" onClick={() => move(-1)} className="hidden rounded-full px-5 py-3 font-medium text-muted transition hover:text-ink lg:block">
              {t("Kembali")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
