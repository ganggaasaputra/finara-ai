import { attachDatabasePool } from "@vercel/functions";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient, type Prisma } from "../../generated/prisma/client";

const MAX_CONNECTIONS = 5;
const IDLE_MS = 5_000;

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diisi");
  const pool = new Pool({ connectionString, max: MAX_CONNECTIONS, idleTimeoutMillis: IDLE_MS });
  // Koneksi yang menganggur ditutup dulu sebelum Vercel menidurkan servernya, supaya tidak menggantung di Supabase.
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

export type Db = ReturnType<typeof createDb>;
/** Klien di dalam satu transaksi database (lihat `inTurn`). */
export type Tx = Prisma.TransactionClient;

// Disimpan di globalThis supaya muat ulang otomatis saat `npm run dev` tidak membuat klien baru terus-menerus.
const store = globalThis as typeof globalThis & { finaraDb?: Db };

/** Satu klien database untuk semua permintaan di server yang sama. Jangan ditutup; koneksinya diatur oleh pool. */
export function getDb(): Db {
  return (store.finaraDb ??= createDb());
}

/**
 * Jalankan `work` sebagai satu transaksi, bergiliran per pengguna. Untuk pola "periksa dulu, baru tulis": permintaan
 * serentak dari pengguna yang sama menunggu gilirannya, jadi pemeriksaannya tidak memakai angka yang sudah basi.
 */
export function inTurn<R>(db: Db, userId: string, work: (tx: Tx) => Promise<R>): Promise<R> {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
    return work(tx);
  });
}
