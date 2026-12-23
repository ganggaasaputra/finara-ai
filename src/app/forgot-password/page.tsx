import Link from "@/components/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotForm } from "./forgot-form";
import { getT } from "@/lib/i18n/server";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const { error } = await searchParams;
  return (
    <AuthShell>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">{t("Lupa password")}</h1>
      <p className="mt-2 text-muted">{t("Masukkan emailmu. Kami kirim link untuk membuat password baru.")}</p>

      <ForgotForm initialError={error} />

      <p className="mt-8 text-center text-sm text-muted">
        {t("Sudah ingat?")}{" "}
        <Link href="/login" className="font-bold text-accent underline underline-offset-2">
          {t("Masuk")}
        </Link>
      </p>
    </AuthShell>
  );
}
