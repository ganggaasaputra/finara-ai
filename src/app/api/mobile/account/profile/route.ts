import { mobileRoute, readBody, reply } from "@/lib/mobile-api";
import { storeProfile } from "@/lib/profile";
import { updateTokenUser } from "@/lib/supabase/user";

// Simpan data diri. Isian yang ditolak dijawab { errors: { <kolom>: "..." } }.
//   PUT /api/mobile/account/profile

export const PUT = mobileRoute(async ({ user, request, token, t }) => {
  const { errors, error } = await storeProfile(user.id, await readBody(request), t, (fullName) => updateTokenUser(token, { data: { full_name: fullName } }));
  if (errors || error) return reply({ error: error ?? Object.values(errors!).join(". "), errors }, 400);
  return reply({});
});
