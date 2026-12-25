import { BackLink } from "@/components/back";
import Link from "@/components/link";
import { AuthShell, AuthTitle } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";
import { LoginForm } from "./login-form";

// Alamat hanya membawa kode. Kalimatnya ditulis di sini, supaya link palsu tidak bisa menampilkan pesan karangan.
const NOTICES = new Map([
  ["google", tr("Masuk dengan Google gagal. Coba lagi.")],
  ["google-off", tr("Login Google belum bisa dipakai. Coba lagi nanti.")],
]);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const notice = NOTICES.get((await searchParams).error ?? "");
  return (
    <AuthShell>
      <BackLink href="/onboarding" className="mb-3 lg:hidden" />
      <AuthTitle title={t("Masuk ke Finara AI")}>{t("Masukkan email yang terdaftar untuk masuk.")}</AuthTitle>

      <LoginForm notice={notice && t(notice)} />
      <GoogleButton />

      <p className="mt-8 text-center text-sm text-muted">
        {t("Belum punya akun?")}{" "}
        <Link href="/signup" className="font-semibold text-accent underline underline-offset-2">
          {t("Daftar")}
        </Link>
      </p>
    </AuthShell>
  );
}
