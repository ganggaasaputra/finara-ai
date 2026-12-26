"use client";

import { useState, useTransition } from "react";
import { Alert } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { ForgotPin } from "../lock/forgot-pin";
import { updatePassword, type NewPasswordState } from "../login/actions";
import { checkPin } from "../pin/actions";
import { PIN_LENGTH, PinInput } from "../pin/pin-input";
import { StepFrame } from "../pin/step-frame";
import { ResetForm } from "./reset-form";
import { useT } from "@/lib/i18n/provider";

type Props = {
  /** User punya PIN, jadi PIN-nya diminta dulu. */
  askPin: boolean;
  email: string;
};

/** "Ubah password" dari Profil: PIN dulu, lalu password baru. */
export function ChangePassword({ askPin, email }: Props) {
  const t = useT();
  const [pin, setPin] = useState("");
  const [passed, setPassed] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const exit = { href: "/account", label: t("Batal") };

  function restart(message = "") {
    setPassed(false);
    setPin("");
    setError(message);
  }

  function change(next: string) {
    if (pending) return;
    setError("");
    setPin(next);
    if (next.length < PIN_LENGTH) return;
    startTransition(async () => {
      const { error } = await attempt(checkPin(next), t);
      if (error) restart(error);
      else setPassed(true);
    });
  }

  // PIN ikut dikirim, karena server memeriksanya lagi sebelum menyimpan.
  async function save(previous: NewPasswordState, formData: FormData) {
    formData.set("pin", pin);
    const result = await attempt(updatePassword(previous, formData), t);
    if (result.wrongPin) restart(result.error);
    return result;
  }

  if (askPin && !passed) {
    return (
      <StepFrame step={1} total={2} title={t("Ubah password")} hint={t("Masukkan PIN dulu.")} exit={exit}>
        <div className="mt-10 flex flex-col items-center gap-5 md:mt-8 md:items-start">
          <PinInput value={pin} onChange={change} status={error ? "error" : "idle"} />
          {pending && <p className="text-sm text-muted">{t("Memeriksa…")}</p>}
          {error && <Alert tone="error">{error}</Alert>}
        </div>
        <ForgotPin />
      </StepFrame>
    );
  }

  return (
    <StepFrame
      step={2}
      total={askPin ? 2 : 1}
      title={askPin ? t("Password baru") : t("Ubah password")}
      hint={t("Buat password baru untuk {email}.", { email })}
      onBack={askPin ? () => restart() : undefined}
      exit={exit}
    >
      <ResetForm save={save} autoFocus={askPin} />
    </StepFrame>
  );
}
