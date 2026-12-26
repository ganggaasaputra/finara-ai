import type { Metadata } from "next";
import { FocusShell } from "@/components/focus-shell";
import { requireUser } from "@/lib/auth";
import { hasPin } from "@/lib/pin-lock";
import { PinPad } from "./pin-pad";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const user = await requireUser();
  return { title: (await hasPin(user.id)) ? t("Ubah PIN") : t("Buat PIN") };
}

/** Langkah PIN saat mendaftar, dan tempat membuat atau mengubah PIN dari Profil (`?dari=profil`). */
export default async function PinPage({ searchParams }: { searchParams: Promise<{ dari?: string }> }) {
  const user = await requireUser();
  const { dari } = await searchParams;
  const changing = await hasPin(user.id);
  return (
    <FocusShell>
      {/* key: kalau PIN ternyata sudah ada, langkahnya diulang dari PIN lama. */}
      <PinPad key={String(changing)} changing={changing} fromProfile={dari === "profil"} />
    </FocusShell>
  );
}
