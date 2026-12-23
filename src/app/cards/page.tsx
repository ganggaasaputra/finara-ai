import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { BRANDS, type Brand } from "@/lib/card";
import { getDb } from "@/lib/db";
import { CardsFlow } from "./cards-flow";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Kartu") };
}

export default async function CardsPage() {
  const user = await requireUser();
  const db = getDb();
  const rows = await db.card
    .findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  const cards = rows.map(({ id, holderName, brand, last4 }) => ({
    id,
    holderName,
    last4,
    brand: BRANDS.includes(brand as Brand) ? (brand as Brand) : ("other" as const),
  }));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col px-6 py-6">
      <CardsFlow cards={cards} email={user.email} />
    </main>
  );
}
