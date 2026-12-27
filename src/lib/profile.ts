import { z } from "zod";
import { COUNTRY_CODES, type CountryCode } from "@/components/countries";
import { getDb } from "@/lib/db";
import { tr, type T } from "@/lib/i18n/translate";

// Data diri: dipakai pengaturan awal (/setup) dan halaman Profil > Data diri.

export type ProfileValues = {
  fullName: string;
  username: string;
  birthDate: string;
  addressLine: string;
  city: string;
  postcode: string;
  country: CountryCode;
};
/** Data diri dari database, siap diisikan ke formulir. */
export function profileValues(row: Omit<ProfileValues, "birthDate" | "country"> & { birthDate: Date; country: string }): ProfileValues {
  const { fullName, username, addressLine, city, postcode } = row;
  return {
    fullName,
    username,
    birthDate: row.birthDate.toISOString().slice(0, 10),
    addressLine,
    city,
    postcode,
    country: COUNTRY_CODES.find((code) => code === row.country) ?? "ID",
  };
}

export type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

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

/**
 * Periksa lalu simpan data diri. `errors` = pesan per kolom, `error` = gagal menyimpan. `created` = baru pertama kali diisi.
 * `rename` mengganti nama di akun Supabase, yang dipakai sapaan di Beranda dan nama di menu.
 */
export async function storeProfile(
  userId: string,
  input: unknown,
  t: T,
  rename: (fullName: string) => Promise<unknown>,
): Promise<{ created?: boolean; errors?: ProfileErrors; error?: string }> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const errors: ProfileErrors = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as keyof ProfileValues] ??= t(issue.message);
    return { errors };
  }

  const data = { ...parsed.data, birthDate: new Date(`${parsed.data.birthDate}T00:00:00Z`) };
  const db = getDb();
  let created = false;
  try {
    created = !(await db.profile.findUnique({ where: { userId }, select: { userId: true } }));
    await db.profile.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { errors: { username: t("Username itu sudah dipakai. Pilih yang lain.") } };
    console.error("storeProfile error", e);
    return { error: t("Data belum bisa disimpan. Coba lagi.") };
  }

  await rename(data.fullName);
  return { created };
}
