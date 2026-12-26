"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePasswordChange } from "@/lib/auth";
import { clearRecovery, clearUnlock, matchPin } from "@/lib/pin-lock";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { tr, type T } from "@/lib/i18n/translate";

const creds = z.object({
  email: z.string().trim().toLowerCase().email(tr("Format email tidak valid")),
  password: z.string().min(8, tr("Password minimal 8 karakter")),
});

function parse(formData: FormData) {
  return creds.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
}

/** Pesan error yang menyebut kolom mana yang bermasalah. */
function invalidMessage(error: z.ZodError, t: T) {
  return error.issues.map((i) => t(i.message)).join(". ");
}

/** Status form masuk. Email dikembalikan supaya tidak hilang saat ada error; password tidak pernah. */
export type SignInState = { error?: string; email?: string };

/** Hanya email atau password yang salah yang boleh disebut salah. Gangguan server jangan membuat pengguna mengira lupa password. */
function signInError(error: { status?: number; code?: string; message: string }, t: T) {
  if (error.status === 429) return t("Terlalu banyak percobaan masuk. Tunggu beberapa menit, lalu coba lagi.");
  if (error.status && error.status < 500) return t("Email atau password salah");
  console.error("Masuk gagal:", error.code, error.message);
  return t("Server sedang tidak bisa dihubungi. Coba lagi sebentar.");
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const t = await getT();
  const email = String(formData.get("email") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) return { email, error: invalidMessage(parsed.error, t) };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Belum verifikasi: lanjutkan ke layar kode, user bisa minta kode baru di sana.
    if (error.code === "email_not_confirmed") {
      await rememberPendingEmail(parsed.data.email);
      redirect("/signup/verify");
    }
    return { email, error: signInError(error, t) };
  }
  redirect("/dashboard");
}

// Email yang menunggu verifikasi disimpan di cookie, bukan di URL, supaya tidak tercatat di riwayat.
async function rememberPendingEmail(email: string) {
  (await cookies()).set("pending_email", email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
}

export type VerifyState = { error?: string; info?: string };

/** Cocokkan kode 6 digit dari email. Berhasil = akun aktif dan langsung masuk. */
export async function verifySignupCode(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const t = await getT();
  const email = (await cookies()).get("pending_email")?.value;
  if (!email) redirect("/signup");
  const token = String(formData.get("code") ?? "");
  if (!/^\d{6}$/.test(token)) return { error: t("Kode harus 6 angka.") };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { error: t("Kode salah atau sudah kedaluwarsa. Coba lagi atau kirim ulang.") };

  (await cookies()).delete("pending_email");
  redirect("/setup");
}

/** Kirim ulang kode verifikasi ke email yang sedang menunggu. */
export async function resendSignupCode(): Promise<VerifyState> {
  const t = await getT();
  const email = (await cookies()).get("pending_email")?.value;
  if (!email) redirect("/signup");

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) return { error: t("Kode belum bisa dikirim. Tunggu beberapa saat, lalu coba lagi.") };
  return { info: t("Kode baru sudah dikirim. Cek juga folder spam.") };
}

const signUpSchema = z
  .object({
    name: z.string().trim().min(2, tr("Nama minimal 2 karakter")).max(60, tr("Nama maksimal 60 karakter")),
    email: z.string().trim().toLowerCase().email(tr("Format email tidak valid")),
    password: z.string().min(8, tr("Password minimal 8 karakter")).max(72, tr("Password maksimal 72 karakter")),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: tr("Konfirmasi password tidak sama") });

/** Status form daftar. Nama dan email dikembalikan supaya tidak hilang saat ada error; password tidak pernah. */
export type SignUpState = { error?: string; name?: string; email?: string };

/** Ubah error Supabase menjadi kalimat yang bisa ditindaklanjuti. Pesan aslinya berbahasa Inggris dan teknis, jadi hanya dicatat di log. */
function signUpError(error: { code?: string; message: string }, t: T) {
  if (/already (been )?registered/i.test(error.message)) return t("Email ini sudah terdaftar. Silakan masuk.");
  if (/rate limit/i.test(error.message)) {
    return t("Terlalu banyak email konfirmasi terkirim. Tunggu sekitar satu jam lalu coba lagi, atau masuk bila akunmu sudah ada.");
  }
  if (error.code === "weak_password") return t("Password itu terlalu mudah ditebak. Pakai password lain.");
  if (error.code === "signup_disabled") return t("Pendaftaran akun baru sedang ditutup.");
  console.error("Pendaftaran gagal:", error.code, error.message);
  if (/sending .*email/i.test(error.message)) {
    return t("Akun belum dibuat karena kode verifikasi gagal dikirim. Coba lagi nanti, atau lanjut dengan Google di bawah.");
  }
  return t("Akun belum bisa dibuat. Coba lagi nanti.");
}

/** Buat akun baru: nama, email, password, dan konfirmasi password. */
export async function registerAccount(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const t = await getT();
  const raw = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  };
  const keep = { name: raw.name, email: raw.email };

  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) return { ...keep, error: invalidMessage(parsed.error, t) };

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.name } },
  });
  if (error) {
    return { ...keep, error: signUpError(error, t) };
  }
  if (!data.session) {
    await rememberPendingEmail(parsed.data.email);
    redirect("/signup/verify");
  }
  // Tanpa verifikasi email: langsung ke data diri, sama seperti jalur yang memakai kode.
  redirect("/setup");
}

/** Alamat situs saat ini, untuk link balik dari Supabase (harus terdaftar di Redirect URLs). */
async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export type ResetRequestState = { error?: string; sent?: boolean; email?: string };

/** Kirim link atur ulang password. Jawabannya sama untuk email terdaftar maupun tidak. */
export async function requestPasswordReset(_prev: ResetRequestState, formData: FormData): Promise<ResetRequestState> {
  const t = await getT();
  const email = String(formData.get("email") ?? "");
  const parsed = creds.shape.email.safeParse(email);
  if (!parsed.success) return { email, error: invalidMessage(parsed.error, t) };

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await siteOrigin()}/auth/recovery`,
  });
  if (error) {
    const limited = /rate limit|security purposes/i.test(error.message);
    return {
      email,
      error: limited
        ? t("Terlalu banyak permintaan email. Tunggu beberapa saat (bisa sampai satu jam), lalu coba lagi.")
        : t("Link belum bisa dikirim. Coba lagi nanti."),
    };
  }
  return { email, sent: true };
}

const newPasswordSchema = z
  .object({ password: signUpSchema.shape.password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: tr("Konfirmasi password tidak sama") });

/** `wrongPin` berarti yang ditolak PIN-nya, bukan password barunya. */
export type NewPasswordState = { error?: string; wrongPin?: boolean };

/** Simpan password baru: dari link "lupa password" di email, atau dari Profil. */
export async function updatePassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState> {
  const t = await getT();
  const parsed = newPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) return { error: invalidMessage(parsed.error, t) };

  // Password baru bisa dipakai untuk menghapus PIN lewat "Lupa PIN", karena itu PIN-nya diperiksa dulu.
  const user = await requirePasswordChange();
  if (user.needsPin) {
    const pin = formData.get("pin");
    // Formulirnya dibuka sebelum ada PIN, misalnya PIN-nya dibuat di tab lain: buka lagi supaya PIN diminta.
    if (!pin) redirect("/reset-password?dari=profil");
    const match = await matchPin(user.id, pin, t);
    if (match && "error" in match) return { error: match.error, wrongPin: true };
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      error:
        error.code === "same_password"
          ? t("Password baru harus berbeda dari password lama.")
          : t("Password belum bisa disimpan. Minta link baru, lalu coba lagi."),
    };
  }
  await clearRecovery();
  redirect("/dashboard");
}

/** Masuk dengan akun Google lewat Supabase Auth. Google mengembalikan user ke /auth/callback. */
export async function signInWithGoogle() {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteOrigin()}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?error=google-off");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  await clearUnlock();
  redirect("/login");
}
