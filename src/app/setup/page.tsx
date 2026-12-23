import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { COUNTRY_CODES, type CountryCode } from "./countries";
import { SetupWizard } from "./setup-wizard";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Lengkapi akun") };
}

export default async function SetupPage() {
  const user = await requireUser();
  const db = getDb();
  const profile = await db.profile.findUnique({ where: { userId: user.id } });
  const country = COUNTRY_CODES.includes(profile?.country as CountryCode) ? (profile!.country as CountryCode) : "ID";

  const wizard = (
    <SetupWizard
      initial={{
        fullName: profile?.fullName ?? user.name,
        username: profile?.username ?? "",
        birthDate: profile?.birthDate.toISOString().slice(0, 10) ?? "",
        addressLine: profile?.addressLine ?? "",
        city: profile?.city ?? "",
        postcode: profile?.postcode ?? "",
        country,
      }}
    />
  );
  // Pertama kali: lanjutan pendaftaran, jadi kerangkanya sama. Setelah itu halaman ini hanya untuk mengubah data.
  if (!profile) return <AuthShell>{wizard}</AuthShell>;
  return <main className="mx-auto flex min-h-dvh w-full max-w-md flex-1 flex-col px-6 py-6 sm:justify-center">{wizard}</main>;
}
