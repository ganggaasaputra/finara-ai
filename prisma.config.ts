import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js memakai .env.local, tapi dotenv bawaan hanya membaca .env.
config({ path: ".env.local" });
config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Untuk migrasi pakai DIRECT_URL (koneksi langsung), fallback ke DATABASE_URL.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
