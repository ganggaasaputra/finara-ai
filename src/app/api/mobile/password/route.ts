import type { T } from "@/lib/i18n/translate";
import { mobileRoute, readBody, reply } from "@/lib/mobile-api";
import { newPassword } from "@/lib/password";
import { hasPin, matchPin } from "@/lib/pin-lock";
import { updateTokenUser } from "@/lib/supabase/user";

// Ganti password dari Profil. Yang punya PIN wajib menyertakannya, sama seperti di web: password baru bisa dipakai
// untuk menghapus PIN lewat "Lupa PIN".
//   PUT /api/mobile/password  { password, confirm, pin? }

function problemText(code: string, t: T) {
  if (code === "same_password") return t("Password baru harus berbeda dari password lama.");
  if (code === "weak_password") return t("Password itu terlalu mudah ditebak. Pakai password lain.");
  console.error("Ganti password gagal:", code);
  return t("Password belum bisa disimpan. Coba lagi.");
}

export const PUT = mobileRoute(async ({ user, request, token, t }) => {
  const { password, confirm, pin } = await readBody(request);
  const parsed = newPassword.safeParse({ password, confirm });
  if (!parsed.success) return reply({ error: parsed.error.issues.map((i) => t(i.message)).join(". ") }, 400);

  if (await hasPin(user.id)) {
    const match = await matchPin(user.id, pin, t);
    if (match && "error" in match) return reply({ error: match.error, wrongPin: true }, 400);
  }
  const problem = await updateTokenUser(token, { password: parsed.data.password });
  return problem ? reply({ error: problemText(problem, t) }, 400) : reply({ ok: t("Password diperbarui.") });
});
