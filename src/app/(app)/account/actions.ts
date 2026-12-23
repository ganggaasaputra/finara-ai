"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { getDb, type Db } from "@/lib/db";
import { buildBackupJson } from "@/lib/finance/export";
import { decryptToken, downloadBackup, findLatestBackup, refreshAccessToken, revokeToken, uploadBackup } from "@/lib/google-drive";
import { parseBackup, restoreBackup, totalCount, type RestoreCounts } from "@/lib/finance/restore";
import type { T } from "@/lib/i18n/translate";
import { getLocale, getT } from "@/lib/i18n/server";

// Hanya JPEG kecil hasil olahan browser; tidak menerima URL atau SVG.
const imageSchema = z
  .string()
  .max(60_000)
  .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/);

type Preference = { emailBills: boolean; locale: string } | { budgetAlerts: boolean };

/** Simpan sebagian pengaturan pengingat, lalu muat ulang halaman yang memakainya. */
async function savePreference(on: boolean, data: Preference, path: string): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  // Dipanggil dari browser, jadi tipe TypeScript saja tidak menjamin isinya.
  if (typeof on !== "boolean") return { error: t("Pengaturan tidak valid.") };
  try {
    await getDb().reminderPref.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  } catch {
    return { error: t("Belum bisa menyimpan. Coba lagi.") };
  }
  revalidatePath(path);
  return {};
}

/** Saklar email pengingat tagihan. Bahasanya ikut disimpan, karena penjadwal email tidak punya cookie. */
export async function setBillEmails(on: boolean) {
  return savePreference(on, { emailBills: on, locale: await getLocale() }, "/account");
}

/** Saklar peringatan budget di Beranda. Tersimpan per pengguna; tanpa baris pengaturan, bawaannya menyala. */
export async function setBudgetAlerts(on: boolean) {
  return savePreference(on, { budgetAlerts: on }, "/dashboard");
}

export async function saveAvatar(image: string): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const parsed = imageSchema.safeParse(image);
  if (!parsed.success) return { error: t("Foto tidak bisa dipakai. Coba foto lain.") };

  const db = getDb();
  try {
    await db.avatar.upsert({
      where: { userId: user.id },
      create: { userId: user.id, image: parsed.data },
      update: { image: parsed.data },
    });
  } catch {
    return { error: t("Foto belum bisa disimpan. Coba lagi.") };
  }
  // Seluruh layout, karena foto juga tampil di navbar.
  revalidatePath("/", "layout");
  return {};
}

/** Izin untuk membuka Drive pengguna. Sambungan yang izinnya sudah dicabut dihapus, karena tidak berguna lagi. */
async function openDrive(db: Db, userId: string, t: T): Promise<{ error: string } | { error?: undefined; accessToken: string; fileId: string | null }> {
  const link = await db.driveLink.findUnique({ where: { userId } });
  if (!link) return { error: t("Google Drive belum tersambung.") };

  const refreshToken = await decryptToken(link.refreshToken);
  const access = refreshToken ? await refreshAccessToken(refreshToken) : ({ ok: false, revoked: true } as const);
  if (access.ok) return { accessToken: access.accessToken, fileId: link.fileId };
  if (!access.revoked) return { error: t("Tidak bisa menghubungi Google. Coba lagi.") };

  await db.driveLink.delete({ where: { userId } });
  revalidatePath("/account");
  return { error: t("Izin Google Drive sudah tidak berlaku. Sambungkan lagi.") };
}

/** Simpan backup data keuangan ke Google Drive pengguna. Memperbarui file yang sama setiap kali. */
export async function backupToDrive(): Promise<{ error?: string; at?: string }> {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  try {
    const drive = await openDrive(db, user.id, t);
    if (drive.error !== undefined) return { error: drive.error };

    const result = await uploadBackup(drive.accessToken, drive.fileId, await buildBackupJson(db, user.id));
    if (!result.ok) {
      console.error("backupToDrive upload error", result.error);
      return { error: t("Backup belum berhasil. Coba lagi.") };
    }
    const at = new Date();
    await db.driveLink.update({ where: { userId: user.id }, data: { fileId: result.fileId, lastBackupAt: at } });
    revalidatePath("/account");
    return { at: at.toISOString() };
  } catch (e) {
    console.error("backupToDrive error", e);
    return { error: t("Backup belum berhasil. Coba lagi.") };
  }
}

/** Putuskan Google Drive: cabut izin di Google (bila bisa) lalu hapus sambungan di sini. File backup di Drive tidak dihapus. */
export async function disconnectDrive(): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  try {
    const link = await db.driveLink.findUnique({ where: { userId: user.id } });
    if (link) {
      const token = await decryptToken(link.refreshToken);
      if (token) await revokeToken(token);
      await db.driveLink.delete({ where: { userId: user.id } });
    }
  } catch (e) {
    console.error("disconnectDrive error", e);
    return { error: t("Belum bisa memutuskan. Coba lagi.") };
  }
  revalidatePath("/account");
  return {};
}

/** Hasil pratinjau atau pemulihan: berapa baris di backup yang belum ada di aplikasi (atau baru ditambahkan). */
export type RestoreResult = { error?: string; counts?: RestoreCounts; backupAt?: string };

/** Baca file backup dari Drive dan jalankan pemulihan. dryRun hanya menghitung, tanpa menulis. */
async function runDriveRestore(db: Db, userId: string, t: T, dryRun: boolean): Promise<RestoreResult> {
  const drive = await openDrive(db, userId, t);
  if (drive.error !== undefined) return { error: drive.error };

  let fileId = drive.fileId;
  if (!fileId) {
    // Baru disambungkan ulang: pakai backup terbaru yang masih ada di Drive. fileId sengaja tidak disimpan, supaya
    // "Backup sekarang" membuat file baru dan tidak menimpa backup lama dengan data yang mungkin sudah berkurang.
    const found = await findLatestBackup(drive.accessToken);
    if (!found.ok) return { error: t("Tidak bisa membaca backup dari Google Drive. Coba lagi.") };
    if (!found.fileId) return { error: t("Belum ada backup di Google Drive. Tekan Backup sekarang dulu.") };
    fileId = found.fileId;
  }

  const file = await downloadBackup(drive.accessToken, fileId);
  if (!file.ok) {
    return { error: file.notFound ? t("File backup tidak ditemukan di Google Drive. Buat backup baru.") : t("Tidak bisa membaca backup dari Google Drive. Coba lagi.") };
  }
  const backup = parseBackup(file.text);
  if (!backup) return { error: t("File backup tidak valid atau bukan dari Finara AI.") };

  const counts = await restoreBackup(db, userId, backup, dryRun);
  return { counts, backupAt: backup.exportedAt };
}

/** Cek isi backup di Drive: berapa data yang belum ada di aplikasi. Tidak mengubah apa pun. */
export async function previewDriveRestore(): Promise<RestoreResult> {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  try {
    return await runDriveRestore(db, user.id, t, true);
  } catch (e) {
    console.error("previewDriveRestore error", e);
    return { error: t("Belum bisa memeriksa backup. Coba lagi.") };
  }
}

/** Pulihkan dari backup di Drive. Hanya menambah data yang belum ada; data yang ada tidak diubah atau dihapus. */
export async function restoreFromDrive(): Promise<RestoreResult> {
  const t = await getT();
  const user = await requireUser();
  const db = getDb();
  try {
    const result = await runDriveRestore(db, user.id, t, false);
    if (result.counts && totalCount(result.counts) > 0) {
      for (const path of ["/dashboard", "/transactions", "/spending", "/pay", "/account/categories"]) revalidatePath(path);
    }
    return result;
  } catch (e) {
    console.error("restoreFromDrive error", e);
    return { error: t("Pemulihan belum berhasil. Coba lagi.") };
  }
}
