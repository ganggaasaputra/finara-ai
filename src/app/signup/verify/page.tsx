import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { StepHeader } from "../step-header";
import { VerifyForm } from "./verify-form";
import { getT } from "@/lib/i18n/server";
import { SLOT, slot } from "@/lib/i18n/translate";

export default async function VerifyEmailPage() {
  const t = await getT();
  const email = (await cookies()).get("pending_email")?.value;
  if (!email) redirect("/signup/account");

  const [before, after] = slot(
    t("Kami kirim 6 angka ke {email}. Kalau email itu sudah pernah terdaftar, kode tidak dikirim, langsung masuk saja.", { email: SLOT }),
  );
  return (
    <AuthShell>
      <StepHeader back="/signup/account" step={3} />
      <h1 className="font-display text-2xl font-semibold">{t("Cek emailmu")}</h1>
      <p className="mt-1 text-sm text-muted">
        {before}
        <span className="break-all font-medium text-ink">{email}</span>
        {after}
      </p>
      <VerifyForm />
    </AuthShell>
  );
}
