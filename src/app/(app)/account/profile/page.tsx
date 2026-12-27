import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n/server";
import { profileValues } from "@/lib/profile";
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

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-6">
      <PageHeader title={t("Data diri")} />
      <ProfileEditor
        email={user.email}
        image={avatar?.image ?? null}
        // Akun yang dulu melewati pengaturan awal belum punya baris data diri.
        filled={profile !== null}
        initial={profile ? profileValues(profile) : { fullName: user.name, username: "", birthDate: "", addressLine: "", city: "", postcode: "", country: "ID" }}
        save={updateProfile}
      />
    </div>
  );
}
