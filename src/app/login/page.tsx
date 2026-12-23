import { BackLink } from "@/components/back";
import Link from "@/components/link";
import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { PasswordField } from "@/components/password-field";
import { Alert, MailIcon } from "@/components/ui";
import { signIn } from "./actions";
import { getT } from "@/lib/i18n/server";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; info?: string }>;
}) {
  const t = await getT();
  const { error, info } = await searchParams;
  return (
    <AuthShell>
      <BackLink href="/onboarding" className="mb-3 lg:hidden" />
      <AuthTitle title={t("Masuk ke Finara AI")}>{t("Masukkan email yang terdaftar untuk masuk.")}</AuthTitle>

      <form noValidate className="mt-8 flex flex-col gap-5">
        {error && <Alert tone="error">{error}</Alert>}
        {info && <Alert tone="info">{info}</Alert>}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium">
            {t("Email")}
          </label>
          <div className="field">
            <MailIcon width={20} height={20} />
            <input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder={t("nama@email.com")} required className="input" />
          </div>
        </div>
        <PasswordField id="password" name="password" label={t("Password")} autoComplete="current-password" required />
        <Link href="/forgot-password" className="-mt-2 self-end text-sm font-medium text-accent underline-offset-2 hover:underline">
          {t("Lupa password?")}
        </Link>

        {/* Pudar sampai email dan password terisi; dihitung oleh CSS, jadi isian otomatis browser ikut terbaca. */}
        <button formAction={signIn} className="btn btn-primary btn-needs-input">
          {t("Masuk")}
        </button>
      </form>
      <GoogleButton />

      <p className="mt-8 text-center text-sm text-muted">
        {t("Belum punya akun?")}{" "}
        <Link href="/signup" className="font-semibold text-accent underline underline-offset-2">
          {t("Daftar")}
        </Link>
      </p>
    </AuthShell>
  );
}
