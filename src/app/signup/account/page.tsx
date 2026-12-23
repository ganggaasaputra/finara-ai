import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "../signup-form";
import { StepHeader } from "../step-header";
import { getT } from "@/lib/i18n/server";

export default async function SignupAccountPage() {
  const t = await getT();
  return (
    <AuthShell>
      <StepHeader back="/signup" step={2} />
      <h1 className="font-display text-2xl font-semibold">{t("Buat akun")}</h1>
      <p className="mt-1 text-sm text-muted">{t("Isi data di bawah. Kami kirim kode ke emailmu untuk verifikasi.")}</p>
      <SignupForm />
    </AuthShell>
  );
}
