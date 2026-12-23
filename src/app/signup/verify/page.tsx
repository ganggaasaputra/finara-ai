import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { StepHeader } from "../step-header";
import { VerifyForm } from "./verify-form";
import Link from "@/components/link";
import { getT } from "@/lib/i18n/server";
import { SLOT, slot } from "@/lib/i18n/translate";

export default async function VerifyEmailPage() {
  const t = await getT();
  const email = (await cookies()).get("pending_email")?.value;
  if (!email) redirect("/signup");

  const [before, after] = slot(t("Masukkan kode 6 angka yang kami kirim ke {email}.", { email: SLOT }));
  return (
    <AuthShell>
      <StepHeader back="/signup" step={2} />
      <AuthTitle title={t("Cek emailmu")}>
        {before}
        <span className="font-medium text-ink wrap-anywhere">{email}</span>
        {after}
      </AuthTitle>
      <VerifyForm />
      <p className="mt-6 text-center text-xs text-muted">
        {t("Kode tidak datang? Cek folder spam. Email yang sudah terdaftar tidak dikirimi kode, jadi langsung masuk saja.")}{" "}
        <Link href="/login" transitionTypes={["nav-back"]} className="font-semibold text-accent underline underline-offset-2">
          {t("Masuk")}
        </Link>
      </p>
    </AuthShell>
  );
}
