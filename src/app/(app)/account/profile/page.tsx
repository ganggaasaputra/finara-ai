import type { Metadata } from "next";
import { COUNTRY_CODES, type CountryCode } from "@/components/countries";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { updateProfile } from "./actions";
import { ProfileEditor } from "./profile-editor";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Data diri") };
}

export default async function PersonalInfoPage() {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  const [profile, avatar] = await Promise.all([
    db.profile.findUnique({ where: { userId: user.id } }),
    db.avatar.findUnique({ where: { userId: user.id }, select: { image: true } }),
  ]);
  const country = COUNTRY_CODES.find((code) => code === profile?.country) ?? ("ID" satisfies CountryCode);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-6">
      <PageHeader title={t("Data diri")} />
      <ProfileEditor
        email={user.email}
        image={avatar?.image ?? null}
        // Akun yang dulu melewati pengaturan awal belum punya baris data diri.
        filled={profile !== null}
        initial={{
          fullName: profile?.fullName ?? user.name,
          username: profile?.username ?? "",
          birthDate: profile?.birthDate.toISOString().slice(0, 10) ?? "",
          addressLine: profile?.addressLine ?? "",
          city: profile?.city ?? "",
          postcode: profile?.postcode ?? "",
          country,
        }}
        save={updateProfile}
      />
    </div>
  );
}
