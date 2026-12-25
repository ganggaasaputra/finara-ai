import Link from "@/components/link";
import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { ForgotForm } from "./forgot-form";
import { getT } from "@/lib/i18n/server";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const { error } = await searchParams;
  return (
    <AuthShell>
      <AuthTitle title={t("Lupa password")}>{t("Masukkan emailmu. Kami kirim link untuk membuat password baru.")}</AuthTitle>

      <ForgotForm
        initialError={error === "link" ? t("Link tidak berlaku. Minta link baru, lalu buka di browser yang sama dengan saat memintanya.") : undefined}
      />

      <p className="mt-8 text-center text-sm text-muted">
        {t("Sudah ingat?")}{" "}
        <Link href="/login" className="font-semibold text-accent underline underline-offset-2">
          {t("Masuk")}
        </Link>
      </p>
    </AuthShell>
  );
}
