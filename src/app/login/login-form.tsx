"use client";

import { useActionState } from "react";
import Link from "@/components/link";
import { PasswordField } from "@/components/password-field";
import { Alert, MailIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import { signIn, type SignInState } from "./actions";

/** Form masuk. Bila gagal, email yang sudah diketik tetap ada. `notice` adalah pesan awal, misalnya login Google gagal. */
export function LoginForm({ notice }: { notice?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: notice });

  return (
    <form action={action} noValidate className="mt-8 flex flex-col gap-5">
      {state.error && <Alert tone="error">{state.error}</Alert>}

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
            placeholder={t("nama@email.com")}
            defaultValue={state.email}
            required
            className="input"
          />
        </div>
      </div>
      <PasswordField id="password" name="password" label={t("Password")} autoComplete="current-password" required />
      <Link href="/forgot-password" className="-my-1 -mt-3 self-end py-1 text-sm font-medium text-accent underline-offset-2 hover:underline">
        {t("Lupa password?")}
      </Link>

      {/* Pudar sampai email dan password terisi; dihitung oleh CSS, jadi isian otomatis browser ikut terbaca. */}
      <button disabled={pending} className="btn btn-primary btn-needs-input">
        {pending ? t("Memeriksa…") : t("Masuk")}
      </button>
    </form>
  );
}
