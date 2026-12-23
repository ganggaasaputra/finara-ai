"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createSupabaseServer } from "@/lib/supabase/server";
import { COUNTRY_CODES } from "./countries";
import { getT } from "@/lib/i18n/server";
import { tr } from "@/lib/i18n/translate";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, tr("Nama lengkap minimal 2 karakter")).max(60, tr("Nama lengkap maksimal 60 karakter")),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,20}$/, tr("Username 3–20 karakter: huruf, angka, titik, atau garis bawah")),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, tr("Pilih tanggal lahir"))
    .refine((v) => {
      const d = new Date(`${v}T00:00:00Z`);
      // Tolak tanggal yang tidak ada (mis. 31 Februari), terlalu lama, atau di masa depan.
      return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) && v >= "1900-01-01" && d <= new Date();
    }, tr("Tanggal lahir tidak valid")),
  addressLine: z.string().trim().min(5, tr("Alamat minimal 5 karakter")).max(200, tr("Alamat maksimal 200 karakter")),
  city: z.string().trim().min(2, tr("Isi kota")).max(80, tr("Nama kota terlalu panjang")),
  postcode: z.string().trim().regex(/^[A-Za-z0-9 -]{3,10}$/, tr("Kode pos tidak valid")),
  country: z.enum(COUNTRY_CODES, { message: tr("Pilih negara") }),
});

export type SetupState = { error?: string };

/** Simpan data account setup milik user yang sedang masuk. */
export async function saveProfile(_prev: SetupState, formData: FormData): Promise<SetupState> {
  const t = await getT();
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => t(i.message)).join(". ") };

  const data = { ...parsed.data, birthDate: new Date(`${parsed.data.birthDate}T00:00:00Z`) };
  const db = getDb();
  let firstTime = false;
  try {
    firstTime = !(await db.profile.findUnique({ where: { userId: user.id }, select: { userId: true } }));
    await db.profile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { error: t("Username itu sudah dipakai. Pilih yang lain.") };
    return { error: t("Data belum bisa disimpan. Coba lagi.") };
  }

  // Sapaan di dashboard memakai nama ini.
  const supabase = await createSupabaseServer();
  await supabase.auth.updateUser({ data: { full_name: data.fullName } });
  // Setup pertama dilanjutkan ke verifikasi; mengubah data nanti cukup kembali ke dashboard.
  redirect(firstTime ? "/verification" : "/dashboard");
}
