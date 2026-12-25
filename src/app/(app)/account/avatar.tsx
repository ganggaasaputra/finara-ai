"use client";

import { useState, useTransition } from "react";
import { CameraIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { saveAvatar } from "./actions";
import { useT } from "@/lib/i18n/provider";

const SIZE = 160;

/** Potong tengah jadi persegi dan perkecil di browser, supaya foto asli tidak pernah dikirim. */
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

/** Foto profil yang bisa diganti. `onHero` = dipasang di atas kartu biru. */
export function Avatar({ image, initial, onHero = false }: { image: string | null; initial: string; onHero?: boolean }) {
  const t = useT();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    startTransition(async () => {
      const photo = await shrink(file).catch(() => null);
      if (!photo) return setError(t("File itu bukan foto yang bisa dibaca."));
      setError((await attempt(saveAvatar(photo), t)).error ?? "");
    });
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <label className={`relative cursor-pointer rounded-full ${pending ? "opacity-50" : ""}`}>
        {image ? (
          // Data URL kecil dari database, tidak perlu optimasi gambar.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={t("Foto profil")} width={80} height={80} className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <span className={`grid h-20 w-20 place-items-center rounded-full font-display text-2xl font-semibold ${onHero ? "glass-clear text-hero-ink" : "bg-accent-soft text-accent"}`}>
            {initial}
          </span>
        )}
        <span className={`absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full ${onHero ? "bg-white text-[#304ffe] shadow-sm" : "glass-accent"}`}>
          <CameraIcon width={16} height={16} />
        </span>
        <input type="file" accept="image/*" onChange={pick} disabled={pending} aria-label={t("Ganti foto profil")} className="sr-only" />
      </label>
      {error && (
        <p role="alert" className={`text-xs ${onHero ? "text-hero-ink" : "text-over"}`}>
          {error}
        </p>
      )}
    </div>
  );
}
