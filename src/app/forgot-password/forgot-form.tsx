"use client";

import { useActionState } from "react";
import { Alert, MailIcon } from "@/components/ui";
import { requestPasswordReset, type ResetRequestState } from "../login/actions";
import { useT } from "@/lib/i18n/provider";

export function ForgotForm({ initialError }: { initialError?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<ResetRequestState, FormData>(requestPasswordReset, {
    error: initialError,
  });

  return (
    <form action={action} noValidate className="mt-8 flex flex-col gap-4">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.sent && (
        <Alert tone="success">
          {t("Kalau email itu terdaftar, link atur ulang sudah dikirim. Cek juga folder spam, lalu buka link di browser ini.")}
        </Alert>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          {t("Email")}
        </label>
        <div className="field">
          <MailIcon width={20} height={20} />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            defaultValue={state.email}
            className="input"
          />
        </div>
      </div>

      <button disabled={pending} className="btn btn-primary mt-2">
        {pending ? t("Mengirim…") : t("Kirim link")}
      </button>
    </form>
  );
}
