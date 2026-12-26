"use client";

import { useActionState } from "react";
import { PasswordField } from "@/components/password-field";
import { Alert } from "@/components/ui";
import { updatePassword, type NewPasswordState } from "../login/actions";
import { useT } from "@/lib/i18n/provider";

type Props = {
  /** Cara menyimpannya, kalau ada yang harus ikut dikirim. Bawaannya langsung ke server. */
  save?: (previous: NewPasswordState, formData: FormData) => Promise<NewPasswordState>;
  autoFocus?: boolean;
};

export function ResetForm({ save = updatePassword, autoFocus }: Props) {
  const t = useT();
  const [state, action, pending] = useActionState<NewPasswordState, FormData>(save, {});

  return (
    <form action={action} noValidate className="mt-8 flex flex-col gap-4">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <PasswordField
        id="password"
        name="password"
        label={t("Password baru")}
        autoComplete="new-password"
        hint={t("Minimal 8 karakter.")}
        autoFocus={autoFocus}
      />
      <PasswordField id="confirm" name="confirm" label={t("Konfirmasi password baru")} autoComplete="new-password" />

      <button disabled={pending} className="btn btn-primary mt-2">
        {pending ? t("Menyimpan…") : t("Simpan password")}
      </button>
    </form>
  );
}
