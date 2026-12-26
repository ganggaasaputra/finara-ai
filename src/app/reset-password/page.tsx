import type { Metadata } from "next";
import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { FocusShell } from "@/components/focus-shell";
import { requirePasswordChange } from "@/lib/auth";
import { ChangePassword } from "./change-password";
import { ResetForm } from "./reset-form";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Ubah password") };
}

/** Password baru: dari Profil (`?dari=profil`), atau dari link "lupa password" di email. Yang punya PIN diminta PIN-nya dulu. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ dari?: string }> }) {
  const t = await getT();
  const { email, needsPin } = await requirePasswordChange();
  const { dari } = await searchParams;
  if (needsPin || dari === "profil") {
    return (
      <FocusShell>
        <ChangePassword askPin={needsPin} email={email} />
      </FocusShell>
    );
  }
  return (
    <AuthShell>
      <AuthTitle title={t("Password baru")}>{t("Buat password baru untuk {email}.", { email })}</AuthTitle>

      <ResetForm />
    </AuthShell>
  );
}
