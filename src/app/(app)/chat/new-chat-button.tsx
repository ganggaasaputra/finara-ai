"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PlusIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import { startNewChat } from "./actions";

/** Tombol "+" di atas tombol kirim: mulai percakapan baru dengan layar kosong dan konteks AI yang bersih. */
export function NewChatButton() {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function press() {
    setError("");
    start(async () => {
      const res = await attempt(startNewChat(), t);
      if (res.error) setError(res.error);
      // Buang ?q= dari Beranda supaya pertanyaan lama tidak terisi lagi di chat yang baru.
      else router.replace("/chat/room");
    });
  }

  return (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={press}
        disabled={pending}
        aria-label={t("Chat baru")}
        title={t("Chat baru")}
        className="grid h-10 w-10 place-items-center rounded-full glass-bar text-accent transition active:scale-90 disabled:opacity-60"
      >
        <PlusIcon width={20} height={20} />
      </button>
      {error && (
        <p role="alert" className="absolute bottom-full right-0 mb-2 w-max max-w-56 rounded-xl bg-over-soft px-3 py-2 text-xs text-over">
          {error}
        </p>
      )}
    </div>
  );
}
