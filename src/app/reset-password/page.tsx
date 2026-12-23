import { AuthShell } from "@/components/auth-shell";
import { requireUser } from "@/lib/auth";
import { ResetForm } from "./reset-form";
import { getT } from "@/lib/i18n/server";

export default async function ResetPasswordPage() {
  const t = await getT();
  const user = await requireUser();
  return (
    <AuthShell>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">{t("Password baru")}</h1>
      <p className="mt-2 text-muted">{t("Buat password baru untuk {email}.", { email: user.email })}</p>

      <ResetForm />
    </AuthShell>
  );
}
