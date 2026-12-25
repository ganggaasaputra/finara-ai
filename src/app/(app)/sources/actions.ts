"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb, inTurn } from "@/lib/db";
import { refreshFinance } from "@/lib/finance/refresh";
import { brandOf, MAX_SOURCES, SOURCE_KINDS, SOURCE_NAME_MAX, type Source } from "@/lib/finance/sources";
import { getT } from "@/lib/i18n/server";

// Bank, dompet digital, dan kartu. Hanya nama dan 4 angka terakhir kartu: tidak tersambung ke rekening mana pun.

const input = z.object({
  kind: z.enum(SOURCE_KINDS),
  brand: z.string().max(20).nullable(),
  name: z.string().trim().min(2).max(SOURCE_NAME_MAX),
  last4: z.string().regex(/^\d{4}$/).nullable(),
});

type AddSourceResult = { source: Source; error?: undefined } | { error: string };

export async function addSource(values: z.input<typeof input>): Promise<AddSourceResult> {
  const t = await getT();
  const user = await requireUser();
  const parsed = input.safeParse(values);
  if (!parsed.success || (parsed.data.kind === "card") !== (parsed.data.last4 !== null)) return { error: t("Periksa lagi isiannya.") };
  const { kind, name, last4 } = parsed.data;
  const brand = brandOf(parsed.data.brand)?.kind === kind ? parsed.data.brand : null;

  try {
    const result = await inTurn(getDb(), user.id, async (tx): Promise<AddSourceResult> => {
      const rows = await tx.account.findMany({ where: { userId: user.id, kind: { not: "cash" } }, select: { id: true, kind: true, name: true, archivedAt: true } });
      const active = rows.filter((r) => !r.archivedAt);
      if (active.some((r) => r.name.toLowerCase() === name.toLowerCase())) return { error: t("{name} sudah ada di sumber danamu. Pakai nama lain.", { name }) };
      if (active.length >= MAX_SOURCES) return { error: t("Maksimal {max} sumber dana. Hapus salah satu dulu.", { max: MAX_SOURCES }) };

      // Pernah dihapus lalu ditambahkan lagi: pakai baris lama, supaya riwayatnya menyatu.
      const old = rows.find((r) => r.kind === kind && r.name.toLowerCase() === name.toLowerCase());
      const data = { kind, name, brand, last4 };
      const { id } = old
        ? await tx.account.update({ where: { id: old.id, userId: user.id }, data: { ...data, archivedAt: null }, select: { id: true } })
        : await tx.account.create({ data: { userId: user.id, ...data }, select: { id: true } });
      return { source: { id, ...data } };
    });
    if (!result.error) refreshFinance("/sources");
    return result;
  } catch (e) {
    console.error("addSource error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** Hanya disembunyikan dari pilihan. Barisnya tetap ada, karena menghapusnya ikut menghapus transaksinya. */
export async function deleteSource(formData: FormData) {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  await getDb().account.updateMany({
    where: { id: id.data, userId: user.id, kind: { not: "cash" }, archivedAt: null },
    data: { archivedAt: new Date(), last4: null },
  });
  refreshFinance("/sources");
}
