"use client";

import { useActionState } from "react";
import { PasswordField } from "@/components/password-field";
import { Alert } from "@/components/ui";
import { updatePassword, type NewPasswordState } from "../login/actions";
import { useT } from "@/lib/i18n/provider";

export function ResetForm() {
  const t = useT();
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(updatePassword, {});

  return (
    <form action={action} noValidate className="mt-8 flex flex-col gap-4">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <PasswordField id="password" name="password" label={t("Password baru")} autoComplete="new-password" hint={t("Minimal 8 karakter.")} />
      <PasswordField id="confirm" name="confirm" label={t("Konfirmasi password baru")} autoComplete="new-password" />

      <button disabled={pending} className="btn btn-primary mt-2">
        {pending ? t("Menyimpan…") : t("Simpan password")}
      </button>
    </form>
  );
}
