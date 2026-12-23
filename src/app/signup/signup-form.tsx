"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { PasswordField } from "@/components/password-field";
import { Alert, MailIcon, UserIcon } from "@/components/ui";
import { registerAccount, type SignUpState } from "../login/actions";
import { useT } from "@/lib/i18n/provider";

export function SignupForm() {
  const t = useT();
  const [state, action, pending] = useActionState<SignUpState, FormData>(registerAccount, {});
  const [filled, setFilled] = useState(false);
  const [email, setEmail] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // Tombol baru aktif setelah semua kolom terisi.
  function check() {
    const data = new FormData(form.current!);
    setFilled(["name", "email", "password", "confirm"].every((key) => String(data.get(key) ?? "") !== ""));
  }

  // Minta user memastikan alamat email dulu, baru kirim.
  function ask(e: React.FormEvent) {
    e.preventDefault();
    setEmail(String(new FormData(form.current!).get("email") ?? "").trim());
    dialog.current?.showModal();
  }

  return (
    <>
      <form ref={form} action={action} onSubmit={ask} onInput={check} noValidate className="mt-8 flex flex-col gap-4">
        {state.error && <Alert tone="error">{state.error}</Alert>}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            {t("Nama")}
          </label>
          <div className="field">
            <UserIcon width={20} height={20} />
            <input id="name" name="name" type="text" autoComplete="name" defaultValue={state.name} className="input" />
          </div>
        </div>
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
        <PasswordField id="password" name="password" label={t("Password")} autoComplete="new-password" hint={t("Minimal 8 karakter.")} />
        <PasswordField id="confirm" name="confirm" label={t("Konfirmasi password")} autoComplete="new-password" />

        <button disabled={!filled || pending} className="btn btn-primary mt-2">
          {pending ? t("Membuat akun…") : t("Daftar")}
        </button>
      </form>

      <dialog
        ref={dialog}
        aria-labelledby="confirm-title"
        className="m-auto w-[min(22rem,calc(100%-2rem))] rounded-3xl bg-surface p-6 text-center text-ink backdrop:bg-black/60 dark:border-b-2 dark:border-accent"
      >
        <span className="mx-auto grid h-28 w-28 place-items-center rounded-full border-8 border-accent/20 bg-accent-soft text-accent">
          <MailIcon width={44} height={44} />
        </span>
        <h2 id="confirm-title" className="mt-5 text-balance font-display text-xl font-semibold">
          {t("Pastikan emailmu sebelum kami kirim kode")}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {t("Sudah benar?")} <strong className="break-all font-semibold text-ink">{email}</strong>
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              dialog.current?.close();
              // Kirim langsung lewat action agar tidak membuka popup lagi.
              const data = new FormData(form.current!);
              startTransition(() => action(data));
            }}
          >
            {t("Ya")}
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>
            {t("Tidak")}
          </button>
        </div>
      </dialog>
    </>
  );
}
