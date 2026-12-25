import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { requirePasswordChange } from "@/lib/auth";
import { ResetForm } from "./reset-form";
import { getT } from "@/lib/i18n/server";

export default async function ResetPasswordPage() {
  const t = await getT();
  const user = await requirePasswordChange();
  return (
    <AuthShell>
      <AuthTitle title={t("Password baru")}>{t("Buat password baru untuk {email}.", { email: user.email })}</AuthTitle>

      <ResetForm />
    </AuthShell>
  );
}
