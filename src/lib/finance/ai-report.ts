import type { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client";
import type { Db } from "@/lib/db";

// Tulisan AI yang disimpan supaya tidak dibuat ulang setiap halaman dibuka: cek mingguan dan hasil konsultasi.

export type ReportKind = "weekly" | "consult";
export type Saved<C> = { key: string; content: C; createdAt: Date };

/** Tulisan tersimpan, yang terbaru dulu. Isi yang bentuknya sudah tidak dikenali dilewati. */
export async function savedReports<C>(db: Db, userId: string, kind: ReportKind, schema: z.ZodType<C>, take = 12): Promise<Saved<C>[]> {
  const rows = await db.aiReport.findMany({ where: { userId, kind }, orderBy: { createdAt: "desc" }, take });
  return rows.flatMap((row) => {
    const content = schema.safeParse(row.content);
    return content.success ? [{ key: row.key, content: content.data, createdAt: row.createdAt }] : [];
  });
}

/** Simpan, atau ganti yang lama dengan `key` yang sama. */
export async function saveReport(db: Db, userId: string, kind: ReportKind, key: string, content: Prisma.InputJsonObject) {
  const data = { content, createdAt: new Date() };
  await db.aiReport.upsert({ where: { userId_kind_key: { userId, kind, key } }, update: data, create: { userId, kind, key, ...data } });
}
