import { attachDatabasePool } from "@vercel/functions";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../../generated/prisma/client";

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

// Disimpan di globalThis supaya muat ulang otomatis saat `npm run dev` tidak membuat klien baru terus-menerus.
const store = globalThis as typeof globalThis & { finaraDb?: Db };

/** Satu klien database untuk semua permintaan di server yang sama. Jangan ditutup; koneksinya diatur oleh pool. */
export function getDb(): Db {
  return (store.finaraDb ??= createDb());
}
