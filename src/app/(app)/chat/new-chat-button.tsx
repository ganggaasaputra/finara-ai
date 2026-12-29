"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PlusIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import { startNewChat } from "./actions";

/** Tombol "+" di kepala chat: mulai percakapan baru dengan layar kosong dan konteks AI yang bersih. */
export function NewChatButton({ disabled }: { disabled: boolean }) {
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
    <div className="relative">
      <button
        type="button"
        onClick={press}
        disabled={disabled || pending}
        aria-label={t("Chat baru")}
        title={t("Chat baru")}
        className="grid h-10 w-10 place-items-center rounded-full bg-surface [box-shadow:var(--shadow)] transition active:scale-90 disabled:opacity-50"
      >
        <PlusIcon width={20} height={20} />
      </button>
      {error && (
        <p role="alert" className="absolute top-full right-0 mt-3 w-max max-w-64 rounded-2xl glass-bar px-4 py-2 text-sm text-over">
          {error}
        </p>
      )}
    </div>
  );
}
