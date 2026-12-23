import Link from "@/components/link";
import { AuthShell } from "@/components/auth-shell";
import { WelcomeArt } from "../onboarding/illustrations";
import { StepHeader } from "./step-header";
import { getT } from "@/lib/i18n/server";

export default async function SignupWelcomePage() {
  const t = await getT();
  return (
    <AuthShell>
      <StepHeader back="/login" step={1} />
      <div className="flex flex-col items-center text-center [--ob-bg:var(--paper)] [--ob-blue:var(--accent)]">
        <WelcomeArt />
        <h1 className="mt-6 text-balance font-display text-2xl font-semibold">{t("Buat akun Finara AI")}</h1>
        <p className="mt-2 text-sm text-muted">
          {t("Catat pengeluaran dengan kalimat atau foto struk, dan lihat ke mana uangmu pergi.")}
        </p>
      </div>
      <div className="mt-8 flex flex-col gap-3">
        <Link href="/signup/account" className="btn btn-primary">
          {t("Daftar")}
        </Link>
        <Link href="/login" className="btn btn-quiet">
          {t("Masuk")}
        </Link>
      </div>
    </AuthShell>
  );
}
