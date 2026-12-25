"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { closeOnBackdrop } from "@/components/dialog";
import { PasswordField } from "@/components/password-field";
import { Alert, MailIcon, UserIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { registerAccount, type SignUpState } from "../login/actions";
import { useT } from "@/lib/i18n/provider";

export function SignupForm() {
  const t = useT();
  const [state, action, pending] = useActionState<SignUpState, FormData>((previous, data) => attempt(registerAccount(previous, data), t), {});
  const [filled, setFilled] = useState(false);
  const [longEnough, setLongEnough] = useState(false);
  const [match, setMatch] = useState<"empty" | "yes" | "no">("empty");
  const [email, setEmail] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // Tombol baru aktif setelah semua kolom terisi. Petunjuk password ikut berubah selama diketik.
  function check() {
    const data = new FormData(form.current!);
    const [password, confirm] = [String(data.get("password") ?? ""), String(data.get("confirm") ?? "")];
    setFilled(["name", "email", "password", "confirm"].every((key) => String(data.get(key) ?? "") !== ""));
    setLongEnough(password.length >= 8);
    // Selama yang diketik masih cocok sejauh ini, jangan dulu disebut salah.
    setMatch(!confirm || (confirm !== password && password.startsWith(confirm)) ? "empty" : confirm === password ? "yes" : "no");
  }

  // Minta user memastikan alamat email dulu, baru kirim.
  function ask(e: React.FormEvent) {
    e.preventDefault();
    setEmail(String(new FormData(form.current!).get("email") ?? "").trim());
    dialog.current?.showModal();
  }

  return (
    <>
      <form ref={form} action={action} onSubmit={ask} onInput={check} noValidate className="mt-6 flex flex-col gap-4">
        {state.error && <Alert tone="error">{state.error}</Alert>}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            {t("Nama")}
          </label>
          <div className="field">
            <UserIcon width={20} height={20} />
            <input id="name" name="name" type="text" autoComplete="name" placeholder={t("Nama lengkap")} defaultValue={state.name} className="input" />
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
              placeholder={t("nama@email.com")}
              defaultValue={state.email}
              className="input"
            />
          </div>
        </div>
        <PasswordField id="password" name="password" label={t("Password")} autoComplete="new-password" hint={t("Minimal 8 karakter.")} hintTone={longEnough ? "ok" : "muted"} />
        <PasswordField
          id="confirm"
          name="confirm"
          label={t("Konfirmasi password")}
          autoComplete="new-password"
          hint={match === "yes" ? t("Password sama.") : match === "no" ? t("Konfirmasi password tidak sama") : undefined}
          hintTone={match === "yes" ? "ok" : "error"}
        />

        <button disabled={!filled || pending} className="btn btn-primary mt-2">
          {pending ? t("Membuat akun…") : t("Daftar")}
        </button>
      </form>

      <dialog
        ref={dialog}
        onClick={closeOnBackdrop}
        aria-labelledby="confirm-title"
        className="confirm-dialog m-auto w-[min(22rem,calc(100%-2rem))] rounded-[28px] glass-sheet p-6 text-center"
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
