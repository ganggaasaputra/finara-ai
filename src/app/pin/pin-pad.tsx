"use client";

import { useRef, useState, useTransition } from "react";
import { Alert } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { ForgotPin } from "../lock/forgot-pin";
import { checkPin, savePin } from "./actions";
import { PIN_LENGTH, PinInput } from "./pin-input";
import { StepFrame } from "./step-frame";
import { useT } from "@/lib/i18n/provider";

type Step = "old" | "new" | "repeat";

type Props = {
  /** User sudah punya PIN, jadi layarnya "Ubah PIN". */
  changing: boolean;
  /** Dibuka dari Profil, bukan dari alur pendaftaran. */
  fromProfile: boolean;
};

export function PinPad({ changing, fromProfile }: Props) {
  const t = useT();
  const signingUp = !changing && !fromProfile;
  const steps: Step[] = changing ? ["old", "new", "repeat"] : ["new", "repeat"];
  // PIN dari langkah yang sudah lewat, sesuai urutannya.
  const [passed, setPassed] = useState<string[]>([]);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const step = steps[passed.length];

  const text = {
    old: { title: t("Ubah PIN"), hint: t("Masukkan PIN lama dulu.") },
    new: { title: changing ? t("PIN baru") : t("Buat PIN"), hint: t("4 angka. Jangan pakai tanggal lahir atau angka berurutan.") },
    repeat: { title: t("Ulangi PIN"), hint: t("Masukkan 4 angka yang sama.") },
  }[step];

  function goTo(done: string[], message = "") {
    setPassed(done);
    setPin("");
    setError(message);
  }

  function back() {
    goTo(passed.slice(0, -1));
    // Tombol kembali mengambil fokus; kembalikan supaya keyboard tetap terbuka.
    inputRef.current?.focus();
  }

  function change(next: string) {
    if (pending) return;
    setError("");
    setPin(next);
    if (next.length < PIN_LENGTH) return;
    if (step === "new") return goTo([...passed, next]);
    if (step === "repeat" && next !== passed.at(-1)) return goTo(passed.slice(0, -1), t("PIN tidak sama. Ulangi dari awal."));
    startTransition(async () => {
      if (step === "old") {
        const { error } = await attempt(checkPin(next), t);
        return goTo(error ? [] : [next], error);
      }
      const { error } = await attempt(savePin(next, fromProfile, changing ? passed[0] : undefined), t);
      goTo([], error);
    });
  }

  return (
    <StepFrame
      step={passed.length + 1}
      total={steps.length}
      title={text.title}
      hint={text.hint}
      onBack={passed.length > 0 ? back : undefined}
      exit={signingUp ? { href: "/welcome", label: t("Lewati") } : { href: "/account", label: t("Batal") }}
    >
      <div className="mt-10 flex flex-col items-center gap-5 md:mt-8 md:items-start">
        <PinInput ref={inputRef} value={pin} onChange={change} status={error ? "error" : "idle"} />
        {pending && <p className="text-sm text-muted">{step === "old" ? t("Memeriksa…") : t("Menyimpan…")}</p>}
        {error && <Alert tone="error">{error}</Alert>}
      </div>
      {step === "old" && <ForgotPin />}
    </StepFrame>
  );
}
