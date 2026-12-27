import { z } from "zod";
import { tr } from "@/lib/i18n/translate";

// Aturan password, dipakai saat daftar, atur ulang, dan ganti password, di web maupun aplikasi HP.

export const passwordField = z.string().min(8, tr("Password minimal 8 karakter")).max(72, tr("Password maksimal 72 karakter"));

export const newPassword = z
  .object({ password: passwordField, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: tr("Konfirmasi password tidak sama") });
