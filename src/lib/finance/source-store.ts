import { z } from "zod";
import { currentMonth, monthRange } from "@/lib/dates";
import { getDb, inTurn } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { isUuid } from "./entry";
import { listSources } from "./queries";
import { brandOf, KIND_LABEL, MAX_SOURCES, METHOD_LABEL, SOURCE_KINDS, SOURCE_NAME_MAX, type Source } from "./sources";

// Bank, dompet digital, dan kartu. Hanya nama dan 4 angka terakhir kartu: tidak tersambung ke rekening mana pun.

const sourceInput = z.object({
  kind: z.enum(SOURCE_KINDS),
  brand: z.string().max(20).nullable(),
  name: z.string().trim().min(2).max(SOURCE_NAME_MAX),
  last4: z.string().regex(/^\d{4}$/).nullable(),
});

export type SourceInput = z.input<typeof sourceInput>;
export type AddSourceResult = { source: Source; error?: undefined } | { error: string };

export async function storeSource(userId: string, input: unknown, t: T): Promise<AddSourceResult> {
  const parsed = sourceInput.safeParse(input);
  if (!parsed.success || (parsed.data.kind === "card") !== (parsed.data.last4 !== null)) return { error: t("Periksa lagi isiannya.") };
  const { kind, name, last4 } = parsed.data;
  const brand = brandOf(parsed.data.brand)?.kind === kind ? parsed.data.brand : null;

  try {
    return await inTurn(getDb(), userId, async (tx): Promise<AddSourceResult> => {
      const rows = await tx.account.findMany({ where: { userId, kind: { not: "cash" } }, select: { id: true, kind: true, name: true, archivedAt: true } });
      const active = rows.filter((r) => !r.archivedAt);
      if (active.some((r) => r.name.toLowerCase() === name.toLowerCase())) return { error: t("{name} sudah ada di sumber danamu. Pakai nama lain.", { name }) };
      if (active.length >= MAX_SOURCES) return { error: t("Maksimal {max} sumber dana. Hapus salah satu dulu.", { max: MAX_SOURCES }) };

      // Pernah dihapus lalu ditambahkan lagi: pakai baris lama, supaya riwayatnya menyatu.
      const old = rows.find((r) => r.kind === kind && r.name.toLowerCase() === name.toLowerCase());
      const data = { kind, name, brand, last4 };
      const { id } = old
        ? await tx.account.update({ where: { id: old.id, userId }, data: { ...data, archivedAt: null }, select: { id: true } })
        : await tx.account.create({ data: { userId, ...data }, select: { id: true } });
      return { source: { id, ...data } };
    });
  } catch (e) {
    console.error("storeSource error", e);
    return { error: t("Gagal menyimpan. Coba lagi.") };
  }
}

/** Hanya disembunyikan dari pilihan. Barisnya tetap ada, karena menghapusnya ikut menghapus transaksinya. */
export async function archiveSource(userId: string, id: unknown) {
  if (!isUuid(id)) return;
  await getDb().account.updateMany({
    where: { id, userId, kind: { not: "cash" }, archivedAt: null },
    data: { archivedAt: new Date(), last4: null },
  });
}

/** Semua sumber dana beserta pengeluarannya bulan ini. Baris pertama selalu dompet tunai, dengan id kosong. */
export async function sourceUsage(userId: string, t: T) {
  const db = getDb();
  const { start, end } = monthRange(currentMonth());
  const [sources, spent] = await Promise.all([
    listSources(db, userId),
    db.transaction.groupBy({
      by: ["accountId", "method"],
      where: { userId, type: "EXPENSE", occurredAt: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
  ]);
  const total = (match: (row: (typeof spent)[number]) => boolean) => spent.filter(match).reduce((s, r) => s + (r._sum.amount ?? 0), 0);

  return [
    { id: "", kind: "cash" as const, brand: null, name: t(METHOD_LABEL.cash), detail: t("Selalu tersedia"), spent: total((r) => r.method === "cash") },
    ...SOURCE_KINDS.flatMap((kind) =>
      sources
        .filter((s) => s.kind === kind)
        .map((s) => ({
          id: s.id,
          kind: s.kind,
          brand: s.brand,
          name: s.name,
          detail: s.last4 ? `${t(KIND_LABEL[kind])} •••• ${s.last4}` : t(KIND_LABEL[kind]),
          spent: total((r) => r.accountId === s.id),
        })),
    ),
  ];
}
