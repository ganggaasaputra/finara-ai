import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { PinPad } from "./pin-pad";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Buat PIN") };
}

export default async function PinPage() {
  const user = await requireUser();
  const db = getDb();
  const existing = await db.pin
    .findUnique({ where: { userId: user.id }, select: { userId: true } });
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col px-6 py-6">
      <PinPad changing={!!existing} />
    </main>
  );
}
