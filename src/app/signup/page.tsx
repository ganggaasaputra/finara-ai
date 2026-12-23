import Link from "@/components/link";
import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { SignupForm } from "./signup-form";
import { StepHeader } from "./step-header";
import { getT } from "@/lib/i18n/server";

export default async function SignupPage() {
  const t = await getT();
  return (
    <AuthShell>
      <StepHeader back="/login" step={1} />
      <AuthTitle title={t("Buat akun")}>{t("Isi data di bawah. Kami kirim kode ke emailmu untuk verifikasi.")}</AuthTitle>
      <SignupForm />
      <GoogleButton />
      <p className="mt-6 text-center text-sm text-muted">
        {t("Sudah punya akun?")}{" "}
        <Link href="/login" transitionTypes={["nav-back"]} className="font-semibold text-accent underline underline-offset-2">
          {t("Masuk")}
        </Link>
      </p>
    </AuthShell>
  );
}
