"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AskArt, ReceiptArt, TypeArt } from "./illustrations";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

const SLIDES = [
  { Art: TypeArt, title: tr("Catat pengeluaran cukup dengan satu kalimat") },
  { Art: ReceiptArt, title: tr("Foto struknya, biar AI yang membaca") },
  { Art: AskArt, title: tr("Tanya ke mana saja uangmu pergi") },
];

export function OnboardingSlides() {
  const t = useT();
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const last = index === SLIDES.length - 1;

  const go = (i: number) => setIndex(Math.max(0, Math.min(SLIDES.length - 1, i)));

  function finish() {
    // Supaya pengunjung yang sudah melihat ini langsung dibawa ke halaman masuk.
    document.cookie = "onboarded=1; path=/; max-age=31536000; samesite=lax";
    router.push("/login");
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col px-6 pb-8">
      <div className="flex h-16 items-center justify-end">
        {!last && (
          <button type="button" onClick={finish} className="text-sm font-medium text-muted hover:text-ink">
            {t("Lewati")}
          </button>
        )}
      </div>

      <div
        className="flex flex-1 items-center overflow-hidden"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const moved = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(moved) > 50) go(index + (moved < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        <div
          className="flex w-full transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {SLIDES.map(({ Art, title }, i) => (
            <section key={title} inert={i !== index} className="flex w-full shrink-0 flex-col items-center gap-10">
              <Art />
              <div className="flex gap-2" aria-hidden="true">
                {SLIDES.map((s, dot) => (
                  <span
                    key={s.title}
                    className={`h-1.5 rounded-full ${dot === i ? "w-3 bg-(--ob-blue)" : "w-6 bg-line dark:bg-[#eaebff]"}`}
                  />
                ))}
              </div>
              <h1 className="min-h-24 text-balance text-center text-2xl font-semibold leading-snug">{t(title)}</h1>
            </section>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {t("Layar {n} dari {total}", { n: index + 1, total: SLIDES.length })}
      </p>
      <button
        type="button"
        onClick={() => (last ? finish() : go(index + 1))}
        className="h-13 w-full rounded-full bg-(--ob-blue) font-medium text-accent-ink transition hover:brightness-110"
      >
        {last ? t("Mulai") : t("Lanjut")}
      </button>
    </div>
  );
}
