import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { SetupWizard } from "./setup-wizard";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Lengkapi akun") };
}

/** Lanjutan pendaftaran, hanya untuk yang belum pernah mengisi. Setelah itu data diri diubah dari Profil. */
export default async function SetupPage() {
  const user = await requireUser();
  const profile = await getDb().profile.findUnique({ where: { userId: user.id }, select: { userId: true } });
  if (profile) redirect("/account/profile");
  return (
    <AuthShell>
      <SetupWizard initial={{ fullName: user.name, username: "", birthDate: "", addressLine: "", city: "", postcode: "", country: "ID" }} />
    </AuthShell>
  );
}
