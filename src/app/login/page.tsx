import Link from "@/components/link";
import { AuthShell } from "@/components/auth-shell";
import { PasswordField } from "@/components/password-field";
import { Alert, ChevronIcon, MailIcon } from "@/components/ui";
import { signIn, signInWithGoogle } from "./actions";
import { getT } from "@/lib/i18n/server";

/** Logo "G" Google, warna resmi. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; info?: string }>;
}) {
  const t = await getT();
  const { error, info } = await searchParams;
  return (
    <AuthShell>
      <Link href="/signup" aria-label={t("Kembali")} className="-ml-2 mb-3 grid h-10 w-10 place-items-center rounded-full">
        <ChevronIcon width={22} height={22} className="rotate-180" />
      </Link>
      <h1 className="font-display text-2xl font-semibold">{t("Masuk ke Finara AI")}</h1>
      <p className="mt-1 text-sm text-muted">{t("Masukkan email yang terdaftar untuk masuk.")}</p>

      {/* Tombol "Masuk" harus tombol submit pertama, supaya Enter tidak memicu login Google. */}
      <form noValidate className="mt-6 flex flex-col gap-4">
        {error && <Alert tone="error">{error}</Alert>}
        {info && <Alert tone="info">{info}</Alert>}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-bold">
            {t("Email")}
          </label>
          <div className="field">
            <MailIcon width={20} height={20} />
            <input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder={t("nama@email.com")} required className="input" />
          </div>
        </div>
        <PasswordField id="password" name="password" label={t("Password")} autoComplete="current-password" required />
        <Link href="/forgot-password" className="-mt-2 self-start text-xs font-medium text-accent">
          {t("Lupa password?")}
        </Link>

        {/* Abu-abu sampai email dan password terisi; dihitung oleh CSS, jadi isian otomatis browser ikut terbaca. */}
        <button
          formAction={signIn}
          className="btn btn-primary btn-needs-input mt-2"
        >
          {t("Masuk")}
        </button>

        <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />
          {t("atau")}
          <span className="h-px flex-1 bg-line" />
        </div>

        <button formAction={signInWithGoogle} className="btn btn-quiet">
          <GoogleLogo />
          {t("Lanjut dengan Google")}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        {t("Belum punya akun?")}{" "}
        <Link href="/signup" className="font-bold text-accent underline underline-offset-2">
          {t("Daftar")}
        </Link>
      </p>
    </AuthShell>
  );
}
